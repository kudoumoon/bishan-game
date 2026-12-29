// Standalone toolchain check. This file is outside the Unreal project.
#include <windows.h>
#include <cstdio>

#if !defined(_M_X64) || _MSC_FULL_VER < 194435211 || _MSC_VER == 1951
#error Use supported x64 MSVC, e.g. 19.44.35211 or newer in the 19.44 family.
#endif

int main() {
    SYSTEM_INFO info{};
    GetNativeSystemInfo(&info);
    std::printf("MSVC %d, Win32 link OK, %lu logical processors\n",
                _MSC_FULL_VER, info.dwNumberOfProcessors);
    return info.dwNumberOfProcessors ? 0 : 1;
}
