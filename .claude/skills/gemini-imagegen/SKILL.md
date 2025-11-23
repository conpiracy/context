# Gemini Image Generation Documentation

This documentation covers Google's Gemini API for image generation and editing tasks. The service requires setting the `GEMINI_API_KEY` environment variable.

## Model Options

Two models are available:
- **gemini-2.5-flash-image** (Nano Banana): Optimized for speed at 1024px resolution
- **gemini-3-pro-image-preview** (Pro): Supports up to 4K for complex work and text rendering

## Core Functionality

The basic workflow uses the `generateContent` endpoint. You pass a prompt and receive both text and image responses. Images can be generated from text descriptions, edited by providing an existing image with modification instructions, or refined iteratively through multi-turn conversations.

## Configuration Features

Output customization includes aspect ratio selection (supporting formats like 16:9, 1:1, and 2:3) and size settings ranging from 1K to 4K resolution. The Pro model enables advanced capabilities such as Google Search grounding for real-time data visualization and composition from multiple reference images (up to 14).

## Best Practices

Effective prompts include specific technical details: "A photorealistic close-up portrait, 85mm lens, soft golden hour light, shallow depth of field" works better than generic requests. For stylized content, specify the artistic approach explicitly. Text-heavy designs perform better with the Pro model using clear font and placement descriptions.

## Additional Notes

Generated images include SynthID watermarks. The API supports REST calls via curl for command-line workflows and Python scripts for programmatic integration.

## Available Scripts

The following scripts are available in the `scripts/` directory:

### generate_image.py
Generate images from text prompts.
```bash
python generate_image.py "A cat in space" cat.png
python generate_image.py "A logo for Acme Corp" logo.png --model gemini-3-pro-image-preview --aspect 1:1
```

### edit_image.py
Edit existing images using text instructions.
```bash
python edit_image.py photo.png "Add a rainbow in the sky" edited.png
python edit_image.py room.jpg "Change the sofa to red leather" room_edited.jpg
```

### compose_images.py
Compose multiple images into a new image (up to 14 reference images).
```bash
python compose_images.py "Create a group photo of these people" group.png person1.png person2.png
python compose_images.py "Apply the art style from the first image to the scene in the second" styled.png style.png photo.png
```

### multi_turn_chat.py
Interactive multi-turn image generation and refinement.
```bash
python multi_turn_chat.py --model gemini-2.5-flash-image --output-dir ./images
```
Commands: `/save [name]`, `/load <path>`, `/clear`, `/quit`

### gemini_images.py
Python library providing a high-level `GeminiImageGenerator` class for programmatic use.
