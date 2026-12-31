import { useEffect, useId, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { inr, matchesProduct } from '../catalogue';

export default function CatalogueSearch({ products }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const container = useRef(null);
  const trigger = useRef(null);
  const input = useRef(null);
  const panelId = useId();
  const navigate = useNavigate();
  const term = query.trim();
  const suggestions = term && products ? products.filter(product => matchesProduct(product, term)).slice(0, 5) : [];
  const results = `/products?${new URLSearchParams({ q: term })}`;

  useEffect(() => {
    if (!open) return;
    input.current?.focus({ preventScroll: true });
    function dismiss(event) {
      if (!container.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, [open]);

  return (
    <div ref={container} className="be-search" onKeyDown={event => {
      if (open && event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
        trigger.current?.focus();
      }
    }}>
      <button ref={trigger} type="button" className="be-header-icon" aria-label="Search products"
        aria-expanded={open} aria-controls={panelId} onClick={() => setOpen(value => !value)}>
        <span className="material-symbols-outlined" aria-hidden="true">search</span>
      </button>
        <div id={panelId} className="be-search-panel" data-open={open} inert={!open}>
          <form role="search" onSubmit={event => {
            event.preventDefault();
            if (term) { setOpen(false); navigate(results); }
          }}>
            <input ref={input} className="be-control" type="search" aria-label="Search catalogue" placeholder="Search products or concerns…"
              value={query} onChange={event => setQuery(event.target.value)} maxLength={100} />
          </form>
          {!!term && (!products ? <p role="status">Catalogue suggestions unavailable. Press Enter to search Shop.</p> : (
            <>
              {!suggestions.length && <p role="status">No matching products.</p>}
              {suggestions.length > 0 && <ul aria-label="Product suggestions">
                {suggestions.map(product => (
                  <li key={product.productId}>
                    <Link to={`/products/${product.productId}`} state={{ back: results }} onClick={() => setOpen(false)}>
                      <span>{product.name}</span><strong>{inr(product.pricePaise)}</strong>
                    </Link>
                  </li>
                ))}
              </ul>}
              <Link className="be-text-action" to={results} onClick={() => setOpen(false)}>View all results</Link>
            </>
          ))}
        </div>
    </div>
  );
}
