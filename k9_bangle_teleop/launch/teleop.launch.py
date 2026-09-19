from launch import LaunchDescription
from launch.actions import DeclareLaunchArgument
from launch.substitutions import LaunchConfiguration
from launch_ros.actions import Node
from ament_index_python.packages import get_package_share_directory
import os


def generate_launch_description():
    config = os.path.join(get_package_share_directory("k9_bangle_teleop"), "config", "teleop.yaml")
    return LaunchDescription([
        DeclareLaunchArgument("config", default_value=config),
        Node(package="k9_bangle_teleop", executable="bangle_teleop",
             name="bangle_teleop", parameters=[LaunchConfiguration("config")], output="screen"),
    ])
