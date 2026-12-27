import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { inr } from '../catalogue';
import ProductArt from './ProductArt';
import './AskBeAura.css';

const topics = [
  { label: 'Skincare', category: 'skincare', pattern: /\b(skin|skincare|face|cleansers?|moisturi[sz]ers?)\b/i },
  { label: 'Haircare', category: 'haircare', pattern: /\b(hair|haircare|shampoos?|frizz)\b/i },
  { label: 'Beard care', category: 'beardcare', pattern: /\b(beard|beardcare)\b/i }
];

function RecommendationCard({ product }) {
  const { skinType, hairType, concerns = [] } = product.match || {};
  const details = [
    skinType && skinType + ' skin',
    hairType && hairType + ' hair',
    ...concerns
  ].filter(Boolean);
  const reason = details.length
    ? 'Catalogue tags match your preferences for ' + new Intl.ListFormat('en-IN').format(details) + '.'
    : 'An approved option from this collection.';

  return (
    <article className="aura-product">
      <div className="flex gap-3 items-center">
        <div className="w-14 h-14 rounded-xl overflow-hidden shrink-0"><ProductArt product={product} compact /></div>
        <div>
          <p className="text-xs">{product.brand} · {product.quantity} {product.unit}</p>
          <h4 className="font-semibold">{product.name}</h4>
          <p className="font-semibold">{inr(product.pricePaise)}</p>
        </div>
      </div>
      <p className="aura-product-reason"><strong>Why it matches</strong><br />{reason}</p>
      <Link to={'/products/' + product.productId} aria-label={'View product: ' + product.name}>View product</Link>
    </article>
  );
}

function Spark() {
  return <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
    <path d="M10 3Q11 12 20 13Q11 14 10 23Q9 14 0 13Q9 12 10 3M19 0Q19.5 4.5 24 5Q19.5 5.5 19 10Q18.5 5.5 14 5Q18.5 4.5 19 0"/>
  </svg>;
}

const chatErrors = {
  400: ['Check your message and remove any contact details or credentials.', 'edit'],
  401: ['Your session ended. Sign in to continue.', 'login'],
  429: ['Chat limit reached. Wait before sending another message.', 'retry'],
  502: ['AI service is temporarily unavailable. Please try again later.', 'retry'],
  503: ['AI chat is temporarily unavailable.', 'retry'],
  504: ['The reply took too long. Please try again.', 'retry']
};

function Conversation({ audience, close }) {
  const modal = useRef(null);
  const log = useRef(null);
  const input = useRef(null);
  const pending = useRef(null);
  const [draft, setDraft] = useState('');
  const [turns, setTurns] = useState([]);
  const [consent, setConsent] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const busy = turns.at(-1)?.loading;

  useEffect(() => {
    const el = modal.current;
    el.showModal();
    return () => {
      pending.current?.abort();
      el.close();
    };
  }, []);

  useEffect(() => {
    log.current.scrollTop = log.current.scrollHeight;
  }, [turns]);

  useEffect(() => {
    if (!cooldown) return;
    const timer = setTimeout(() => setCooldown(0), cooldown * 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  function reset() {
    pending.current?.abort();
    pending.current = null;
    setTurns([]);
    setDraft('');
    input.current.focus();
  }

  function closeDialog(event) {
    event?.preventDefault();
    modal.current.close();
    close();
  }

  async function send(message, mode = 'typed') {
    const text = message.trim();
    if (!text || !consent || cooldown || pending.current) return;
    const history = mode === 'retry' ? turns.slice(0, -1) : turns;
    const reply = data => setTurns([...history, { text, ...data }]);
    if (mode === 'typed') setDraft('');
    if (mode !== 'topic') input.current.focus();
    const controller = new AbortController();
    pending.current = controller;
    const timer = setTimeout(() => controller.abort(), 12000);
    reply({ loading: true });
    try {
      const token = localStorage.getItem('token');
      const messages = history.filter(turn => turn.answer).slice(-5).flatMap(turn => [
        { role: 'user', content: turn.text },
        { role: 'assistant', content: turn.answer.slice(0, 500) }
      ]).concat({ role: 'user', content: text });
      const response = await fetch((import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
        body: JSON.stringify({ audience, consent, messages }),
        signal: controller.signal,
        cache: 'no-store'
      });
      if (pending.current !== controller) return;
      if (!response.ok) {
        if (response.status === 429) {
          const data = await response.json().catch(() => ({}));
          if (pending.current !== controller) return;
          const seconds = Number(response.headers.get('Retry-After')) || data?.retryAfterSeconds;
          setCooldown(Number.isInteger(seconds) && seconds > 0 && seconds <= 60 ? seconds : 60);
        }
        reply({ error: chatErrors[response.status] || ['BeAura could not get a reply. Please try again.', 'retry'] });
        return;
      }
      const data = await response.json();
      if (pending.current !== controller) return;
      if (typeof data?.answer !== 'string' || !data.answer.trim()) throw new Error('Invalid reply');
      reply({ answer: data.answer, products: data.products || [], totalPaise: data.totalPaise,
        routines: data.routines || [], lifestyleTips: data.lifestyleTips || [] });
    } catch {
      if (pending.current === controller) reply({ error: controller.signal.aborted
        ? chatErrors[504] : ['Could not load a reply. Check your connection and try again.', 'retry'] });
    } finally {
      clearTimeout(timer);
      if (pending.current === controller) pending.current = null;
    }
  }

  return (
    <dialog ref={modal} className="aura-chat" aria-labelledby="assistant-title" onCancel={closeDialog}
      onClick={e => { if (e.target === e.currentTarget) closeDialog(); }}>
      <div className="aura-panel">
        <header className="flex items-center gap-3 p-4 border-b border-black/10">
          <span className="aura-mark"><Spark /></span>
          <div className="flex-1">
            <h2 id="assistant-title" className="font-headline text-xl font-bold">Ask BeAura AI</h2>
            <p className="text-xs">{audience === 'women' ? "Women's" : "Men's"} collection</p>
          </div>
          <button onClick={reset} className="text-sm underline underline-offset-4">New chat</button>
          <button onClick={closeDialog} aria-label="Close chat" className="text-2xl w-10">×</button>
        </header>
        <div className="aura-note">Messages are sent to OpenAI to generate a reply. BeAura does not save chat history. Avoid sharing contact, account or sensitive health information.</div>
        <div ref={log} role="log" aria-label="Conversation" tabIndex={0} className="aura-log">
          <div className="aura-intro">
            <Spark />
            <h3 className="font-headline text-3xl">What would you like to explore?</h3>
            <p>Pick a category or type a message like “Show me shampoos for my hair”.</p>
          </div>
          {turns.map(({ text, answer, loading, error, products = [], totalPaise, routines = [], lifestyleTips = [] }, index) => (
            <div key={index}>
              <p className="aura-question"><span className="sr-only">You: </span>{text}</p>
              <div className="aura-reply">
                <span className="sr-only">BeAura AI: </span>
                {loading && <p role="status">Waiting for BeAura’s reply…</p>}
                {error && <p role="alert">{error[0]} {index === turns.length - 1 && (
                  error[1] === 'login' ? <Link to="/login">Sign in</Link> :
                    error[1] === 'edit' ? <button className="underline" onClick={() => {
                      setDraft(text);
                      setTurns(turns.slice(0, -1));
                      input.current.focus();
                    }}>Edit message</button> :
                      <button disabled={!consent || !!cooldown} onClick={() => send(text, 'retry')} className="underline">Retry</button>
                )}</p>}
                {answer}
                {routines.map(routine => (
                  <section key={routine.category} className="aura-product">
                    <h4 className="font-semibold">{routine.title}</h4>
                    <p className="text-xs">Use each product as directed on its package.</p>
                    <ol className="mt-2 list-decimal pl-5">
                      {routine.steps.map(step => {
                        const product = products.find(item => item.productId === step.productId);
                        return product && <li key={step.productId}>{step.action} · {product.name}</li>;
                      })}
                    </ol>
                  </section>
                ))}
                {lifestyleTips.length > 0 && (
                  <section className="aura-product-reason">
                    <h4 className="font-semibold">Everyday care tips</h4>
                    <ul className="list-disc pl-5">{lifestyleTips.map(tip => <li key={tip}>{tip}</li>)}</ul>
                  </section>
                )}
                {products.length > 0 && Number.isSafeInteger(totalPaise) &&
                  <p className="mt-2 font-semibold">Total for one of each: {inr(totalPaise)}</p>}
                {products.map(product => (
                  <RecommendationCard key={product.productId} product={product} />
                ))}
              </div>
            </div>
          ))}
        </div>
        <form className="p-4 bg-white" onSubmit={e => { e.preventDefault(); send(draft); }}>
          <div className="flex flex-wrap gap-2 mb-3">
            {topics.map(t => <button key={t.category} type="button" disabled={busy || !consent || !!cooldown}
              className="aura-topic" onClick={() => send(t.label, 'topic')}>{t.label}</button>)}
          </div>
          <label className="aura-consent">
            <input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} />
            <span>I agree to send my message to OpenAI for this reply.</span>
          </label>
          <div className="aura-composer">
            <textarea ref={input} rows={2} maxLength={500} aria-label="Message BeAura" placeholder="Ask about a category…"
              value={draft} onChange={e => setDraft(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  send(draft);
                }
              }} />
            <button type="submit" aria-label="Send message" className="aura-mark text-2xl" disabled={busy || !draft.trim() || !consent || !!cooldown}>↑</button>
          </div>
          <div className="flex justify-between mt-2 text-xs text-stone-600">
            <span>General guidance only · Not medical advice</span><span>{draft.length}/500</span>
          </div>
        </form>
      </div>
    </dialog>
  );
}

export default function AskBeAura({ audience }) {
  const [open, setOpen] = useState(false);
  const launcher = useRef(null);
  return (
    <div className={'aura-assistant aura-' + audience}>
      <button ref={launcher} className="aura-launch" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <Spark /> Ask BeAura AI
      </button>
      {open && <Conversation audience={audience} close={() => {
        setOpen(false);
        launcher.current?.focus();
      }} />}
    </div>
  );
}
