from launch import LaunchDescription
from launch.actions import DeclareLaunchArgument
from launch.substitutions import LaunchConfiguration
from launch_ros.actions import Node


def generate_launch_description():
    return LaunchDescription([
        DeclareLaunchArgument("watch_address", default_value="E5:5D:2D:CE:6E:E7"),
        Node(package="k9_bangle_teleop", executable="bangle_notify",
             name="bangle_teleop", output="screen",
             parameters=[{"watch_address": LaunchConfiguration("watch_address")}]),
    ])
