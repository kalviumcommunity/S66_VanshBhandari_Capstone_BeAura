import { useState } from 'react';
import ProductArt from './ProductArt';

// Match the side padding to the backgrounds of the current catalogue photos.
const photoBackgrounds = {
  101: '#f6f8f9',
  102: '#e1e4e5',
  103: '#f6f8f9',
  104: '#f6f8f9',
  105: '#f6f8f9',
  106: '#d7bf9f'
};

export default function ProductPhoto({ product, loading = 'lazy', compact = false }) {
  const [failedUrl, setFailedUrl] = useState(null);
  const { imageUrl, name } = product;
  const showPhoto = imageUrl?.startsWith('https://') && failedUrl !== imageUrl;
  const backgroundColor = showPhoto ? photoBackgrounds[product.productId] : undefined;
  return (
    <div className="be-product-media" style={backgroundColor ? { backgroundColor } : undefined}>
      {showPhoto
        ? <img src={imageUrl} alt={name} loading={loading} onError={() => setFailedUrl(imageUrl)} />
        : <ProductArt product={product} compact={compact} />}
    </div>
  );
}
