"""Check hardware before downloading any model. Downloads NOTHING."""

import os
import platform
import shutil

total_gb = None
try:
    import psutil  # optional

    total_gb = psutil.virtual_memory().total / 1e9
except ImportError:
    if platform.system() == "Windows":
        import ctypes

        class MS(ctypes.Structure):
            _fields_ = [
                ("l", ctypes.c_ulong),
                ("m", ctypes.c_ulong),
                ("t", ctypes.c_ulonglong),
                ("a", ctypes.c_ulonglong),
                ("x", ctypes.c_ulonglong * 5),
            ]

        s = MS()
        s.l = ctypes.sizeof(MS)
        ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(s))
        total_gb = s.t / 1e9
free_gb = shutil.disk_usage(os.getcwd()).free / 1e9
print(f"Python {platform.python_version()} on {platform.system()} {platform.machine()}")
print(f"RAM: {total_gb:.1f} GB" if total_gb else "RAM: unknown")
print(f"Free disk here: {free_gb:.1f} GB")
try:
    import torch

    print(f"torch {torch.__version__}  CUDA available: {torch.cuda.is_available()}")
except ImportError:
    print("torch not installed (run 03-setup-project.ps1 -WithML)")
need = {"FinBERT (ProsusAI/finbert)": (0.5, 2), "Ollama llama3.2:3b": (2.0, 6), "Ollama 8B model": (4.7, 10)}
print("\nModel             disk GB  RAM GB  fits?")
for name, (d, r) in need.items():
    ok = (total_gb or 0) >= r and free_gb >= d + 2
    print(f"{name:<28}{d:>5}{r:>8}   {'yes' if ok else 'NO'}")
