# Face Recognition Models

This directory should contain the face-api.js model weights for local deployment.

If models are not present, the app will attempt to load them from CDN (requires internet connection).

## Setup Local Models (Optional but Recommended)

To run without internet dependency, download face-api.js models:

### Option 1: Download from npm package
```bash
# Extract from node_modules
cp node_modules/face-api.js/weights/* public/models/
```

### Required Model Files
- `tiny_face_detector_model-weights_manifest.json`
- `tiny_face_detector_model-weights_shard1` (and other shards if present)
- `face_landmark_68_model-weights_manifest.json`
- `face_landmark_68_model-weights_shard1`
- `face_recognition_model-weights_manifest.json`
- `face_recognition_model-weights_[shard1, shard2, ...]` (multiple shards)
- `face_expression_model-weights_manifest.json`
- `face_expression_model-weights_shard1`

### Model Download Links (CDN Mirrors)
If automatic extraction fails, manually download from:
- Primary: https://cdn.jsdelivr.net/npm/@vladmandic/face-api/dist/models/
- Fallback: https://unpkg.com/face-api.js@0.22.2/weights/

Extract all `.json` and shard files into this `public/models/` directory.

## Verification
After copying models, the console should show:
```
✅ Local models loaded successfully
```

If it shows CDN warnings, check that all manifest files are present in this directory.
