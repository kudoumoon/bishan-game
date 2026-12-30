// A single indexed mesh, in toy-sized units. +X is the nose, +Y is up.
window.createKoukou = function createKoukou(canvas) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true });
  if (!gl) return null;

  const vertex = `
    attribute vec3 position, normal, flex;
    attribute float surface;
    uniform float yaw, flap, blink, swim;
    varying vec3 n, p;
    varying float material;
    void main() {
      float a = yaw + 0.38 * cos(yaw);
      float s = sin(a), c = cos(a);
      mat3 rotation = mat3(c,0.,s, 0.,1.,0., -s,0.,c);
      p = position;
      material = surface;
      n = rotation * normal;
      vec3 pose = position + flap * flex;
      if (surface > 3.5) pose.y = mix(pose.y,6.,blink*.92);
      // The copper ring follows the body, the looser silk ends lag behind.
      float tail = smoothstep(1.,115.,-position.x);
      pose.z += tail * swim * 13.;
      if (surface > 2.5 && surface < 3.5) {
        pose.y += smoothstep(16.,68.,-position.y) * swim * 9.;
      }
      vec3 v = rotation * pose;
      gl_Position = vec4(v.x/139., v.y/92.67, -v.z/200., 1.);
    }`;
  const fragment = `
    precision highp float;
    varying vec3 n, p;
    varying float material;
    uniform float ink, yawn;
    uniform vec4 petals;
    float mark(float d) { return 1.-smoothstep(-.65,.65,d); }
    float petal(vec2 q) { return length((q-vec2(7.,0.))*vec2(1.,2.1))-5.4; }
    // Brush marks follow the mesh, so the pattern stays on the glaze as it turns.
    float bristle(vec2 q) {
      vec2 i = floor(q);
      return fract(sin(dot(i,vec2(37.3,113.9)))*645.7)-.5;
    }
    void main() {
      vec3 N = normalize(n);
      if (N.z < 0.) N = -N;
      vec3 paper = vec3(1., .954, .85);
      vec3 black = vec3(.145,.11,.095);
      vec3 red = vec3(.91,.185,.085);
      vec3 blue = mix(vec3(.13,.26,.56), black, ink);
      vec3 base = blue;
      float gloss = .42;
      float edge = 1.-smoothstep(.09,.27,N.z);
      if (material < .5) {
        base = paper;
        gloss = .34;
        // Carved quatrefoil and crossbar, mirrored on both sides of the glaze.
        vec2 local = p.xy - vec2(34.,-1.);
        vec2 q = abs(local);
        float d = length(vec2(max(q.x,q.y)-14.,min(q.x,q.y)))-15.;
        float found = q.x>q.y ? (local.x>0.?petals.y:petals.w) : (local.y>0.?petals.x:petals.z);
        float flower = mark(abs(d)-2.7);
        flower = max(flower, (.16+.84*found)*mark(min(petal(q),petal(q.yx))));
        flower = max(flower,mark(length(q)-1.8));
        base = mix(base,blue,flower);
        vec2 face = vec2(abs(p.z),p.y);
        if (p.x > 83.) {
          float cheek = 1.-smoothstep(.05,1.,length((face-vec2(36.,-12.))/vec2(13.,10.)));
          base = mix(base, vec3(1.,.54,.43), .65*cheek*(1.-ink));
          float smile = abs(face.y+8.-.05*face.x*face.x);
          float mouth = length((face-vec2(0.,-8.))*vec2(1.,.74))-6.;
          base = mix(base,black,mark(mix(max(smile-1.2,face.x-8.),mouth,yawn)));
          base = mix(base,red,mark(max(face.x-5.5,abs(face.y-32.)-5.)));
        }
        base = mix(base,black,ink*edge);
      } else if (material > 3.5) {
        base = vec3(.095,.064,.049);
        gloss = 1.;
      } else if (material > 2.5) {
        base = red;
        gloss = .24;
      } else if (material > 1.5) {
        base = mix(vec3(.76,.46,.165),black,ink);
        gloss = .84;
      }
      vec2 uv = vec2(p.x + p.z*.42, p.y - p.x*.38 + p.z*.21);
      float brush = bristle(uv*vec2(.12,.46)) + .48*bristle(uv*vec2(.25,1.8));
      float light = clamp(dot(N,normalize(vec3(-.4,.75,.72))) + brush*.12,0.,1.);
      float planes = floor(light*5.+.5)/5.;
      float shine = max(0.,dot(N,normalize(vec3(-.29,.46,.88))));
      float rim = pow(1.-max(0.,N.z),3.);
      vec3 color = base * mix(vec3(.54,.57,.73),vec3(1.15,1.02,.88),mix(planes,light,.23));
      color += gloss * (smoothstep(.965,.99,shine + brush*.024) + .24*pow(shine,15.) + .32*rim);
      color += vec3(.18,.075,.02) * pow(max(0.,-N.y),4.) + .05*brush;
      float value = dot(base, vec3(.24,.65,.11));
      if (material > 1.5 && material < 3.5) value = material > 2.5 ? .45 : .23;
      float wet = clamp(value + brush*.07 + .09*light + .05*rim, .04, 1.);
      vec3 wash = vec3(wet) - vec3(.055,.008,.01)*sin(wet*3.14);
      if (material > 3.5) wash += vec3(smoothstep(.975,.99,shine));
      gl_FragColor = vec4(mix(color,wash,ink),1.);
    }`;

  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn(gl.getProgramInfoLog(program));
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);
  const vertices = [], indices = [];
  const { cos, sin, PI } = Math;
  const tau = PI * 2;
  const still = () => [0, 0, 0];

  // Sample each surface and its two tangents once, keeping animation on the GPU.
  function surface(id, cols, rows, point, displacement = still) {
    const start = vertices.length / 10;
    for (let j = 0; j <= rows; j++) {
      for (let i = 0; i <= cols; i++) {
        const u = i / cols, v = j / rows;
        const xyz = point(u,v);
        const tangent = point(u + .0001, v).map((x,k) => x - xyz[k]);
        const bitangent = point(u, v + .0001).map((x,k) => x - xyz[k]);
        const [a,b,c] = tangent, [d,e,f] = bitangent;
        const normal = [b*f-c*e, c*d-a*f, a*e-b*d];
        const length = Math.hypot(...normal) || 1;
        vertices.push(...xyz, ...normal.map(x => x / length), ...displacement(u,v,xyz), id);
        if (j && i) {
          const n = start + j * (cols+1) + i;
          indices.push(n-cols-2,n-1,n, n-cols-2,n,n-cols-1);
        }
      }
    }
  }

  surface(0,64,48,(u,v) => {
    const x = -cos(PI*v), r = sin(PI*v) * (1 + .12*x);
    return [46 + 80*x, -5 + 61*r*cos(tau*u), 59*r*sin(tau*u)];
  });
  for (const side of [-1,1]) {
    surface(4,28,20,(u,v) => [
      117 + 6.5*cos(PI*v), 6 + 10*sin(PI*v)*cos(tau*u),
      side*(28 + 9*sin(PI*v)*sin(tau*u)),
    ]);
    surface(1,30,22,(u,v) => {
      const radius = sin(PI*v) * (9+8*v);
      return [74 - 40*v + radius*cos(tau*u)*.48,
        -26 - 26*v + radius*cos(tau*u), side*(44+32*v+7*sin(PI*v)*sin(tau*u))];
    }, (u,v) => [0,9*v,side*5*v]);
  }
  surface(1,28,24,(u,v) => {
    const r = Math.sqrt(Math.max(0,1-v*v));
    return [43-23*v+37*r*cos(tau*u), 44+34*v, 11*r*sin(tau*u)];
  });
  surface(2,64,24,(u,v) => {
    const r = 36+8*cos(tau*v);
    return [-84+r*cos(tau*u), -5+r*sin(tau*u), 8*sin(tau*v)];
  }, (u,v,p) => [0,(-40-p[0])*.105,(-40-p[0])*.11]);
  for (const x of [-40,-34]) {
    surface(3,28,14,(u,v) => [
      x+4*sin(tau*v), -5+(10+4*cos(tau*v))*cos(tau*u), (10+4*cos(tau*v))*sin(tau*u),
    ]);
  }
  for (const side of [-1,1]) {
    surface(3,16,24,(u,v) => {
      const w = 2.8*(1-v)+5*sin(PI*v*v);
      return [-38-(44+side*13)*v*v + w*cos(tau*u),
        -12-(58-side*8)*v + 4*sin(tau*v)-w*.45*cos(tau*u), side*5+2*sin(tau*u)];
    }, (u,v) => [10*v,5*v,0]);
  }

  function buffer(type,data) {
    gl.bindBuffer(type, gl.createBuffer());
    gl.bufferData(type, data, gl.STATIC_DRAW);
  }
  buffer(gl.ARRAY_BUFFER, new Float32Array(vertices));
  buffer(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices));
  for (const [i,name] of ['position','normal','flex','surface'].entries()) {
    const attribute = gl.getAttribLocation(program,name);
    gl.enableVertexAttribArray(attribute);
    gl.vertexAttribPointer(attribute, i === 3 ? 1 : 3, gl.FLOAT, false, 40, i*12);
  }
  const [angle, swing, wash] = ['yaw','flap','ink'].map(n => gl.getUniformLocation(program,n));
  const petals = gl.getUniformLocation(program,'petals');
  const [eyes,breath,tail]=['blink','yawn','swim'].map(n=>gl.getUniformLocation(program,n));
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(0,0,0,0);
  return function render(yaw = 0, flap = 0, ink = 0, collected = 15, blink = 0, yawn = 0, swim = 0) {
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform1f(angle,yaw);
    gl.uniform1f(swing,flap);
    gl.uniform1f(wash,ink);
    gl.uniform1f(eyes,blink);
    gl.uniform1f(breath,yawn);
    gl.uniform1f(tail,swim);
    gl.uniform4f(petals,collected&1,(collected>>1)&1,(collected>>2)&1,(collected>>3)&1);
    gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
  };
};
