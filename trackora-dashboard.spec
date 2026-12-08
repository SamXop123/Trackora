# -*- mode: python ; coding: utf-8 -*-
from PyInstaller.utils.hooks import collect_submodules

hiddenimports = ['trackora.windows', 'trackora.windows.daemon', 'trackora.windows.startup', 'trackora.windows.tracker']
hiddenimports += collect_submodules('trackora')


a = Analysis(
    ['trackora\\gui\\__main__.py'],
    pathex=[],
    binaries=[],
    datas=[('trackora/assets', 'trackora/assets')],
    hiddenimports=hiddenimports,
    hookspath=[],
    hooksconfig={},
    runtime_hooks=[],
    excludes=['torch', 'tensorflow', 'pandas', 'scipy', 'matplotlib', 'pygame', 'onnxruntime', 'keras', 'scikit-learn', 'sympy', 'lxml', 'numba', 'llvmlite', 'networkx', 'scikit-image', 'PIL', 'jinja2'],
    noarchive=False,
    optimize=0,
)
pyz = PYZ(a.pure)

exe = EXE(
    pyz,
    a.scripts,
    [],
    exclude_binaries=True,
    name='trackora-dashboard',
    debug=False,
    bootloader_ignore_signals=False,
    strip=False,
    upx=True,
    console=False,
    disable_windowed_traceback=False,
    argv_emulation=False,
    target_arch=None,
    codesign_identity=None,
    entitlements_file=None,
    icon=['trackora\\assets\\trackora_logo.ico'],
)
coll = COLLECT(
    exe,
    a.binaries,
    a.datas,
    strip=False,
    upx=True,
    upx_exclude=[],
    name='trackora-dashboard',
)
