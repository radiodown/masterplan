"""Render an exported 84B apartment GLB with Blender's bpy module. Use --draft to check a view."""

import argparse
import json
import math
from pathlib import Path
from tempfile import TemporaryDirectory

import bpy
from mathutils import Vector
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / ".data" / "finish-qa"
RIG = json.loads((ROOT / "src" / "interiorLighting84b.json").read_text(encoding="utf8"))
VIEWS = {
    "kitchen": ((7.67, 1.40, 9.29), (9.84, 1.05, 8.92), 18.5, -.036),
    "living": ((4.61, 1.37, 10.87), (6.67, 1.19, 13.80), 20, -.055),
    "bedroom": ((3.26, 1.37, 10.98), (1.65, 1.08, 13.41), 20, -.04),
    "bathroom": ((2.14, 1.51, 10.02), (3.36, 1.15, 8.72), 16, -.045),
}


def linear_color(name):
    encoded = bytes.fromhex(RIG["colors"][name].removeprefix("#"))
    channels = [value / 255 for value in encoded]
    return tuple(v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in channels)


def position(x, y, z):
    # Three.js uses Y as vertical. Blender uses Z.
    return Vector((x, -z, y))


def place(scene, name, data, xyz, target):
    obj = bpy.data.objects.new(name, data)
    scene.collection.objects.link(obj)
    obj.location = position(*xyz)
    obj.rotation_euler = (position(*target) - obj.location).to_track_quat("-Z", "Y").to_euler()
    return obj


def load_apartment(source, kitchen):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(source))
    if kitchen:
        old = bpy.data.objects["주방 조리대"]
        for obj in list(old.children_recursive):
            bpy.data.objects.remove(obj, do_unlink=True)
        bpy.data.objects.remove(old, do_unlink=True)
        bpy.ops.import_scene.gltf(filepath=str(kitchen))
        for mat in list(bpy.data.materials):
            base, _, suffix = mat.name.rpartition(".")
            if suffix.isdigit() and (base.startswith("schedule-") or base == "ceiling-diffuser"):
                original = bpy.data.materials.get(base)
                if original:
                    mat.user_remap(original)
    return bpy.context.scene


def light_room(scene):
    world = bpy.data.worlds.new("Diffuse daylight")
    scene.world = world
    if not world.node_tree:
        world.use_nodes = True
    nodes, link = world.node_tree.nodes, world.node_tree.links.new
    coords = nodes.new("ShaderNodeTexCoord")
    axes = nodes.new("ShaderNodeSeparateXYZ")
    ramp = nodes.new("ShaderNodeValToRGB")
    low, high = ramp.color_ramp.elements
    low.position, low.color = 0, (.89, .91, .92, 1)
    high.position, high.color = .64, (.48, .64, .84, 1)
    link(coords.outputs["Normal"], axes.inputs[0])
    link(axes.outputs["Z"], ramp.inputs[0])
    fill = nodes["Background"]
    fill.inputs["Strength"].default_value = .51
    visible_sky = nodes.new("ShaderNodeBackground")
    visible_sky.inputs["Strength"].default_value = 3.1
    for sky in (fill, visible_sky):
        link(ramp.outputs[0], sky.inputs["Color"])
    mix = nodes.new("ShaderNodeMixShader")
    link(nodes.new("ShaderNodeLightPath").outputs["Is Camera Ray"], mix.inputs[0])
    link(fill.outputs[0], mix.inputs[1])
    link(visible_sky.outputs[0], mix.inputs[2])
    link(mix.outputs[0], nodes["World Output"].inputs[0])

    sun = bpy.data.lights.new("Daylight", "SUN")
    sun.energy, sun.angle, sun.color = 4.6, math.radians(3), linear_color("sunlight")
    place(scene, "Daylight", sun, (15, 11.5, 22), (4.7, .4, 7.6))

    def area(name, xyz, target, watts, size, color):
        data = bpy.data.lights.new(name, "AREA")
        data.shape = "RECTANGLE"
        data.size, data.size_y = size
        data.energy, data.color = watts, linear_color(color)
        data.specular_factor = .05
        place(scene, name, data, xyz, target)

    windows = [
        ("South window", (6.19, 1.35, 15.44), (6.18, 1.05, 11.9), 285, (3.12, 1.84)),
        ("Living side window", (8.67, 1.38, 12.81), (5.8, 1.01, 12.5), 178, (1.72, 1.85)),
        ("Kitchen window", (10.56, 1.78, 8.95), (8.1, 1.07, 9.0), 86, (1.13, .93)),
        ("Bedroom window", (8.24, 1.78, 4.4), (5.85, .85, 4.4), 97, (1.49, .97)),
        ("Bedroom outer window", (8.24, 1.78, 1.58), (5.86, .85, 1.58), 97, (1.49, .97)),
        ("Balcony window", (2.65, 1.5, 15.45), (2.65, .88, 11.8), 130, (1.59, 1.78)),
    ]
    for name, xyz, target, watts, size in windows:
        area(name, xyz, target, watts * .31, size, "daylight")
    panels = [
        ("ceiling", 20 * 1.04, (.65, .41), [(5.78, 12.8), (6.57, 12.8)]),
        ("ceiling", 31 * .79, (.5, .5), [(1.93, 12.1), (6.53, 4.74), (5.96, 1.70)]),
        ("ceiling", 10 * 1.04, (.15, .15), [*RIG["kitchenDownlights"], (4.47, 6.6)]),
        ("bathCeiling", 43 * .98, (.115, .98), [(2.78, 9.37), (3.02, 3.78)]),
    ]
    for color, watts, size, locations in panels:
        for x, z in locations:
            area("Basic ceiling light", (x, 2.245, z), (x, 0, z), watts, size, color)


def finish_materials(scene):
    relief = {
        "plank": ("standard-plank", .00065), "art": ("ir-estona-bianco", .0016),
        "kitchen": ("ir-sand-ivory", .0016), "sharedBath": ("el-36lg", .0016),
        "primaryBath": ("el-7036", .0016), "bathFloor": ("ir-spo-white", .0019),
        "entry": ("ir-villy-white", .0016), "balconyFloor": ("ndd8454", .0021),
    }
    for mat in bpy.data.materials:
        if not mat.node_tree:
            continue
        nodes, link = mat.node_tree.nodes, mat.node_tree.links.new
        output = next((n for n in nodes if n.type == "OUTPUT_MATERIAL"), None)
        if not output:
            continue
        if mat.name.startswith("clear-glazing"):
            mat.use_transparent_shadow = True
            glass = nodes.new("ShaderNodeBsdfGlossy")
            glass.inputs["Roughness"].default_value = .026
            fresnel = nodes.new("ShaderNodeFresnel")
            fresnel.inputs["IOR"].default_value = 1.46
            mix = nodes.new("ShaderNodeMixShader")
            link(fresnel.outputs[0], mix.inputs[0])
            link(nodes.new("ShaderNodeBsdfTransparent").outputs[0], mix.inputs[1])
            link(glass.outputs[0], mix.inputs[2])
            link(mix.outputs[0], output.inputs["Surface"])
        elif mat.name.startswith("ceiling-diffuser"):
            emission = nodes.new("ShaderNodeEmission")
            emission.inputs[0].default_value = (*linear_color("diffuser"), 1)
            emission.inputs[1].default_value = 3
            link(emission.outputs[0], output.inputs["Surface"])
        elif mat.name.startswith("schedule-"):
            bsdf = next((n for n in nodes if n.type == "BSDF_PRINCIPLED"), None)
            if not bsdf or not bsdf.inputs["Base Color"].links:
                continue
            tex = bsdf.inputs["Base Color"].links[0].from_node
            if tex.type != "TEX_IMAGE":
                continue
            distance, strength = .0008, .42
            key = mat.name.removeprefix("schedule-")
            if key in relief:
                stem, distance = relief[key]
                height = nodes.new("ShaderNodeTexImage")
                path = ROOT / "src" / "assets" / "finishes84b" / (stem + "-height.webp")
                height.image = bpy.data.images.load(str(path), check_existing=True)
                height.image.colorspace_settings.name = "Non-Color"
                if tex.inputs[0].links:
                    link(tex.inputs[0].links[0].from_socket, height.inputs[0])
                tex, strength = height, .76
            bump = nodes.new("ShaderNodeBump")
            bump.inputs["Distance"].default_value = distance
            bump.inputs["Strength"].default_value = strength
            link(tex.outputs["Color"], bump.inputs["Height"])
            link(bump.outputs["Normal"], bsdf.inputs["Normal"])
    for obj in scene.objects:
        if obj.type == "MESH" and obj.active_material and obj.active_material.name.startswith("clear-glazing"):
            obj.visible_shadow = False


def render(scene, views, output, draft):
    scene.render.engine = "CYCLES"
    cycles = scene.cycles
    cycles.device, cycles.samples = "CPU", 6 if draft else 48
    cycles.use_denoising, cycles.adaptive_threshold = True, .045
    cycles.max_bounces, cycles.diffuse_bounces, cycles.glossy_bounces = 9, 6, 4
    cycles.transparent_max_bounces, cycles.sample_clamp_indirect = 12, 5
    scene.render.threads_mode, scene.render.threads = "FIXED", 10
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look, scene.view_settings.exposure = "AgX - Medium High Contrast", -.45
    settings = scene.render.image_settings
    settings.file_format, settings.color_mode, settings.color_depth, settings.compression = "PNG", "RGB", "8", 35
    scene.render.resolution_x, scene.render.resolution_y = (720, 450) if draft else (2560, 1600)
    scene.render.resolution_percentage = 100

    data = bpy.data.cameras.new("84B interior camera")
    data.clip_start, data.clip_end = .025, 100
    camera = bpy.data.objects.new(data.name, data)
    scene.collection.objects.link(camera)
    scene.camera = camera
    output.mkdir(parents=True, exist_ok=True)
    for view in views:
        origin, target, lens, shift = VIEWS[view]
        data.lens, data.shift_y = lens, shift
        camera.location = position(*origin)
        camera.rotation_euler = (position(*target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        name = ("draft-" if draft else "84B-") + view
        with TemporaryDirectory(dir=output) as temp:
            path = Path(temp) / (name + ".png")
            scene.render.filepath = str(path)
            bpy.ops.render.render(write_still=True)
            if not draft:
                thumb = path.with_name(name + "-preview.webp")
                with Image.open(path) as still:
                    preview = still.resize((480, 300), Image.Resampling.LANCZOS)
                    preview.save(thumb, quality=88, method=6)
            path.replace(output / path.name)
            if not draft:
                thumb.replace(output / thumb.name)


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("views", nargs="*", metavar="ROOM", help=", ".join(VIEWS))
    cli.add_argument("--scene", type=Path, default=CACHE / "84b.glb", help="84B apartment GLB exported from the 3D view")
    cli.add_argument("--kitchen", type=Path, help="Updated kitchen GLB for the original apartment export")
    cli.add_argument("--draft", action="store_true")
    cli.add_argument("--output", type=Path)
    args = cli.parse_args()
    unknown = set(args.views).difference(VIEWS)
    if unknown:
        cli.error("Unknown room: " + ", ".join(sorted(unknown)))
    source = args.scene.resolve()
    if not source.is_file():
        cli.error(f"Apartment GLB not found at {source}. Supply the exported model with --scene.")
    kitchen = args.kitchen
    paired_kitchen = CACHE / "fitted-kitchen.glb"
    if not kitchen and source == CACHE / "84b.glb" and paired_kitchen.is_file():
        kitchen = paired_kitchen
    if kitchen and not kitchen.is_file():
        cli.error(f"Kitchen GLB not found at {kitchen}.")
    apartment = load_apartment(source, kitchen)
    light_room(apartment)
    finish_materials(apartment)
    output = args.output or (CACHE if args.draft else ROOT / "public" / "renders")
    render(apartment, args.views or VIEWS, output, args.draft)
