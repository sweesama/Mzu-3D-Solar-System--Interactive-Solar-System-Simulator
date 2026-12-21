# Local browser dependencies

These unmodified classic scripts keep the existing WebGL renderer and model decoders available when a public CDN is unreachable. This folder does not make the site fully offline. It must be served beside the HTML with the same origin. Use application/wasm for .wasm files.

- [Three.js 0.128.0](https://registry.npmjs.org/three/-/three-0.128.0.tgz) includes build/three.min.js and the controls, loaders, objects, shaders and postprocessing scripts from examples/js, flattened here. See three-LICENSE.txt.
- [Draco](https://github.com/google/draco) glTF decoder files come from that same Three.js package under examples/js/libs/draco/gltf/. See draco/LICENSE.txt. Both the WASM and fallback JavaScript decoders are included.
- [@tweenjs/tween.js 18.6.4](https://registry.npmjs.org/@tweenjs/tween.js/-/tween.js-18.6.4.tgz) supplies dist/tween.umd.js. See tween-LICENSE.txt.

- [Google web-vitals 6.2.3](https://registry.npmjs.org/web-vitals/-/web-vitals-6.2.3.tgz) supplies dist/web-vitals.attribution.iife.js as web-vitals-6.2.3.js. See web-vitals-LICENSE.txt (Apache 2.0).

When upgrading Three.js, replace the matched examples and decoders as a set, then check the home scene and every expedition.
