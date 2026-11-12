import { CubeCamera, HalfFloatType, Mesh, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, WebGLCubeRenderTarget, WebGLRenderTarget } from "three";
import type { Vector3, WebGLRenderer } from "three";

/**
 * Renders the six views round a point into a cube, then unwraps it into an equirectangular (2:1) image —
 * the format phones, Google Photos and Facebook show as a 360° photo. Tone mapping and sRGB are applied here
 * (three.js only applies them when drawing to the screen), matching the on-screen look.
 */
const VERTEX_SHADER = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

const FRAGMENT_SHADER = /* glsl */ `
uniform samplerCube cubeMap;
uniform float exposure;
varying vec2 vUv;
const float PI = 3.141592653589793;

vec3 rrtAndOdtFit(vec3 v) {
  vec3 a = v * (v + 0.0245786) - 0.000090537;
  vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081;
  return a / b;
}

vec3 acesFilmic(vec3 color) {
  const mat3 inputMatrix = mat3(vec3(0.59719, 0.07600, 0.02840), vec3(0.35458, 0.90834, 0.13383), vec3(0.04823, 0.01566, 0.83777));
  const mat3 outputMatrix = mat3(vec3(1.60475, -0.10208, -0.00327), vec3(-0.53108, 1.10813, -0.07276), vec3(-0.07367, -0.00605, 1.07602));
  color *= exposure / 0.6;
  color = inputMatrix * color;
  color = rrtAndOdtFit(color);
  color = outputMatrix * color;
  return clamp(color, 0.0, 1.0);
}

vec3 linearToSrgb(vec3 color) {
  return mix(color * 12.92, 1.055 * pow(color, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), color));
}

void main() {
  float longitude = (vUv.x - 0.5) * 2.0 * PI;
  float latitude = (vUv.y - 0.5) * PI;
  vec3 direction = vec3(cos(latitude) * sin(longitude), sin(latitude), -cos(latitude) * cos(longitude));
  vec3 color = textureCube(cubeMap, direction).rgb;
  gl_FragColor = vec4(linearToSrgb(acesFilmic(color)), 1.0);
}`;

/** Adds the GPano XMP block that marks a JPEG as a 360° photo. */
export const addPanoramaTags = (jpegBytes: Uint8Array, width: number, height: number): Uint8Array => {
  const xmp = `<?xpacket begin="﻿" id="W5M0MpCehiHzreSzNTczkc9d"?><x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about="" xmlns:GPano="http://ns.google.com/photos/1.0/panorama/"><GPano:ProjectionType>equirectangular</GPano:ProjectionType><GPano:UsePanoramaViewer>True</GPano:UsePanoramaViewer><GPano:FullPanoWidthPixels>${width}</GPano:FullPanoWidthPixels><GPano:FullPanoHeightPixels>${height}</GPano:FullPanoHeightPixels><GPano:CroppedAreaImageWidthPixels>${width}</GPano:CroppedAreaImageWidthPixels><GPano:CroppedAreaImageHeightPixels>${height}</GPano:CroppedAreaImageHeightPixels><GPano:CroppedAreaLeftPixels>0</GPano:CroppedAreaLeftPixels><GPano:CroppedAreaTopPixels>0</GPano:CroppedAreaTopPixels></rdf:Description></rdf:RDF></x:xmpmeta><?xpacket end="w"?>`;
  const header = new TextEncoder().encode("http://ns.adobe.com/xap/1.0/\0");
  const body = new TextEncoder().encode(xmp);
  const segmentLength = 2 + header.length + body.length;
  const segment = new Uint8Array(2 + segmentLength);
  segment.set([0xff, 0xe1, segmentLength >> 8, segmentLength & 0xff], 0);
  segment.set(header, 4);
  segment.set(body, 4 + header.length);
  // After the JPEG start marker and, if present, the JFIF (APP0) block.
  let insertAt = 2;
  if (jpegBytes[2] === 0xff && jpegBytes[3] === 0xe0) insertAt = 4 + ((jpegBytes[4] << 8) | jpegBytes[5]);
  const result = new Uint8Array(jpegBytes.length + segment.length);
  result.set(jpegBytes.subarray(0, insertAt), 0);
  result.set(segment, insertAt);
  result.set(jpegBytes.subarray(insertAt), insertAt + segment.length);
  return result;
};

export const capturePanoramaImage = async (renderer: WebGLRenderer, scene: Scene, position: Vector3, outputWidth: number, exposure: number): Promise<Blob> => {
  const width = Math.min(outputWidth, renderer.capabilities.maxTextureSize);
  const height = Math.round(width / 2);
  const faceSize = Math.min(renderer.capabilities.maxCubemapSize, 2 ** Math.round(Math.log2(width / 4)));
  const cubeTarget = new WebGLCubeRenderTarget(faceSize, { type: HalfFloatType, generateMipmaps: false });
  const cubeCamera = new CubeCamera(0.03, 200, cubeTarget);
  const outputTarget = new WebGLRenderTarget(width, height);
  const quadGeometry = new PlaneGeometry(2, 2);
  const material = new ShaderMaterial({ uniforms: { cubeMap: { value: cubeTarget.texture }, exposure: { value: exposure } }, vertexShader: VERTEX_SHADER, fragmentShader: FRAGMENT_SHADER, depthTest: false, depthWrite: false });
  const quadScene = new Scene();
  quadScene.add(new Mesh(quadGeometry, material));
  const quadCamera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const previousTarget = renderer.getRenderTarget();
  try {
    cubeCamera.position.copy(position);
    scene.add(cubeCamera);
    cubeCamera.update(renderer, scene);
    scene.remove(cubeCamera);
    renderer.setRenderTarget(outputTarget);
    renderer.render(quadScene, quadCamera);
    const pixels = new Uint8Array(width * height * 4);
    renderer.readRenderTargetPixels(outputTarget, 0, 0, width, height, pixels);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("This browser cannot make the 360° photo");
    const imageData = context.createImageData(width, height);
    const rowLength = width * 4;
    // WebGL reads from the bottom row up; images start at the top.
    for (let row = 0; row < height; row += 1) imageData.data.set(pixels.subarray((height - 1 - row) * rowLength, (height - row) * rowLength), row * rowLength);
    context.putImageData(imageData, 0, 0);
    const jpeg = await new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Could not encode the 360° photo"))), "image/jpeg", 0.9));
    const tagged = addPanoramaTags(new Uint8Array(await jpeg.arrayBuffer()), width, height);
    return new Blob([tagged.buffer as ArrayBuffer], { type: "image/jpeg" });
  } finally {
    renderer.setRenderTarget(previousTarget);
    cubeTarget.dispose();
    outputTarget.dispose();
    quadGeometry.dispose();
    material.dispose();
  }
};
