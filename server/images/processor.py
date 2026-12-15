"""Image processor: resize and convert to WebP."""

import logging
from pathlib import Path
from io import BytesIO

from PIL import Image

logger = logging.getLogger(__name__)


def process_image(
    input_path: Path,
    cache_dir: str,
    max_dim: int = 400,
    quality: int = 80,
) -> Path | None:
    """Resize image to max_dim and convert to WebP.
    
    Args:
        input_path: Path to source image file
        cache_dir: Directory to save processed WebP
        max_dim: Maximum dimension (width or height) in pixels
        quality: WebP quality (1-100)
        
    Returns:
        Path to processed WebP file, or None if processing failed
    """
    try:
        with Image.open(input_path) as img:
            # Convert to RGB if needed (WebP doesn't support all modes)
            if img.mode in ("RGBA", "LA", "P"):
                # Create white background for transparency
                background = Image.new("RGB", img.size, (255, 255, 255))
                if img.mode == "P":
                    img = img.convert("RGBA")
                if img.mode in ("RGBA", "LA"):
                    background.paste(img, mask=img.split()[-1])
                    img = background
                else:
                    img = img.convert("RGB")
            elif img.mode != "RGB":
                img = img.convert("RGB")

            # Resize if larger than max_dim
            if img.width > max_dim or img.height > max_dim:
                ratio = min(max_dim / img.width, max_dim / img.height)
                new_width = int(img.width * ratio)
                new_height = int(img.height * ratio)
                img = img.resize((new_width, new_height), Image.Resampling.LANCZOS)

            # Save as WebP
            Path(cache_dir).mkdir(parents=True, exist_ok=True)
            output_filename = input_path.stem + ".webp"
            output_path = Path(cache_dir) / output_filename

            img.save(output_path, format="WEBP", quality=quality, method=6)

            logger.debug(f"Processed image: {input_path} -> {output_path} ({img.width}x{img.height})")
            return output_path

    except Exception as e:
        logger.warning(f"Failed to process image {input_path}: {e}")
        return None
