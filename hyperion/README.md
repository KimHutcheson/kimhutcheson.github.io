# HYPERION — Interactive Complexity Explorer
Static browser application. Open hyperion.html on an HTTP server (workers require the matching origin). No backend, API key, paid API, or CDN is required. BEBAS NEUE font is bundled with its OFL license in hyperion.html.

## Advanced rendering
The deep zoom laboratory accepts decimal coordinate strings and computes fixed-point complex iterates with BigInt. Controls permit a zoom exponent up to 500 and a minimum of up to 1,000 decimal digits (automatically raised for the zoom level). Precision is practical and finite; high-resolution high-iteration renders can be slow. Generate restarts rendering and Pause cancels a running worker. WebGL2 surface distance estimation and volume density integration support five 3D fractals, with a lower-resolution CPU fallback.

## Exports
PNG export saves the actual canvas. Configuration JSON is local. Video recording provides real MP4 using H.264 WebCodecs with an ISO-BMFF muxer or native MediaRecorder MP4, depending on browser support. If H.264 is unavailable, the fallback encodes JPEG frames and muxes a genuine Motion JPEG MP4, which is larger and may need a compatible player such as VLC (60 seconds / 250 MB safety limit). WebM is a separately labeled option; it is not renamed as MP4. Video sizes, duration, bitrate, and frame rate are configurable.

## Testing
Run `node test.js` for the decimal arithmetic, graph, cellular automata, MP4 muxer, and mode smoke fixtures. Scientific models are numerical approximations: the Delaunay raster/triangle routines have known degenerate-case limitations, the simplified continuous automata are not exact replicas of all research variants, projected legacy 3D cellular automata are not volume density simulations, and graph exponential searches are bounded and labeled. The full original brainstorm was expansive; not every possible named fractal family or algorithm is implemented.
