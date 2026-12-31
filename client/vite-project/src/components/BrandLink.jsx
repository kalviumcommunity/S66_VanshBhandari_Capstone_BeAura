import { Link } from 'react-router-dom';

export default function BrandLink() {
  return (
    <Link className="be-logo be-brand-link" to="/" aria-label="BeAura home">
      <img src="/beaura-logo.webp" alt="" width="1774" height="887" />
    </Link>
  );
}
