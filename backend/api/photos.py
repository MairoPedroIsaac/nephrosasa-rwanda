"""Turns an uploaded photo into a small, clean JPEG."""
from io import BytesIO

from PIL import Image, ImageOps, UnidentifiedImageError

MAX_UPLOAD = 5 * 1024 * 1024
MAX_SIDE = 8000
SIZE = (256, 256)


class PhotoError(ValueError):
    pass


def clean_photo(upload):
    """Return JPEG bytes. Redrawing the photo also drops hidden details such as GPS location."""
    if upload is None:
        raise PhotoError('Choose a photo first.')
    if upload.size > MAX_UPLOAD:
        raise PhotoError('The photo is too large. The limit is 5 MB.')
    try:
        image = Image.open(upload, formats=('JPEG', 'PNG', 'WEBP'))
        if max(image.size) > MAX_SIDE:
            raise PhotoError('The photo is too large. The limit is 8000 pixels.')
        image = ImageOps.exif_transpose(image).convert('RGB')
        image = ImageOps.fit(image, SIZE)
    except (UnidentifiedImageError, OSError, SyntaxError, Image.DecompressionBombError):
        raise PhotoError('Please choose a JPG, PNG or WebP photo.') from None
    output = BytesIO()
    image.save(output, 'JPEG', quality=85)
    return output.getvalue()
