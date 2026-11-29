from glob import glob
from setuptools import setup

setup(
    name="k9_bangle_teleop", version="0.1.0",
    packages=["k9_bangle_teleop"],
    data_files=[
        ("share/ament_index/resource_index/packages", ["resource/k9_bangle_teleop"]),
        ("share/k9_bangle_teleop", ["package.xml"]),
        ("share/k9_bangle_teleop/config", glob("config/*.yaml")),
        ("share/k9_bangle_teleop/launch", glob("launch/*.py")),
    ],
    install_requires=["setuptools"], zip_safe=True,
    maintainer="Richard Hopkins", maintainer_email="hopkira@users.noreply.github.com",
    description="Authenticated Bangle.js 2 BLE teleoperation bridge",
    license="Unlicense",
    entry_points={"console_scripts": ["bangle_teleop = k9_bangle_teleop.node:main",
                                      "bangle_notify = k9_bangle_teleop.notify_node:main"]},
)
