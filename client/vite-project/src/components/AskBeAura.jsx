import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { inr } from '../catalogue';
import { magneticButton } from '../magneticButton';
import ProductPhoto from './ProductPhoto';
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
        <div className="aura-product-photo"><ProductPhoto product={product} compact /></div>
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

function Conversation({ audience, open, close }) {
  const modal = useRef(null);
  const log = useRef(null);
  const input = useRef(null);
  const pending = useRef(null);
  const [draft, setDraft] = useState('');
  const [turns, setTurns] = useState([]);
  const [recent, setRecent] = useState([]);
  const chatId = useRef(0);
  const nextChatId = useRef(1);
  const historyMenu = useRef(null);
  const [consent, setConsent] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const busy = turns.at(-1)?.loading;

  useEffect(() => () => pending.current?.abort(), []);

  useEffect(() => {
    if (!open) return;
    const el = modal.current;
    el.showModal();
    return () => el.close();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const element = log.current;
    element?.scrollTo({
      top: element.scrollHeight,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
    });
  }, [open, turns]);

  useEffect(() => {
    if (!cooldown) return;
    const timer = setTimeout(() => setCooldown(0), cooldown * 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  function switchChat(next) {
    pending.current?.abort();
    pending.current = null;
    const archived = {
      id: chatId.current,
      draft,
      turns: turns.map(turn => turn.loading
        ? { text: turn.text, error: ['Reply interrupted. You can retry it.', 'retry'] }
        : turn)
    };
    setRecent(current => {
      const remaining = current.filter(chat => chat.id !== next?.id);
      return archived.turns.length || archived.draft.trim() ? [archived, ...remaining] : remaining;
    });
    chatId.current = next?.id ?? nextChatId.current++;
    setTurns(next?.turns ?? []);
    setDraft(next?.draft ?? '');
    if (historyMenu.current) historyMenu.current.open = false;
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
    if (/^(?:please\s+|i\s+(?:want|need|would like)\s+to\s+|(?:can|could)\s+you\s+|how\s+(?:do|can)\s+i\s+)?cancel\s+(?:my|an|the|this)\s+order[.!?]*$/i.test(text.trim())) {
      reply({
        answer: 'Which product would you like to cancel, or do you want to cancel the whole order? You can request cancellation within 24 hours in My orders. I can also point you to a support executive.',
        orderSupport: true
      });
      return;
    }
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
        { role: 'assistant', content: assistantHistoryText(turn) }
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
          <button type="button" onClick={() => switchChat()} className="text-sm">New chat</button>
          <button onClick={closeDialog} aria-label="Close chat" className="text-2xl w-10">×</button>
        </header>
        <Link className="be-text-action aura-support-link" to="/help#support-executive" onClick={() => closeDialog()}>
          Contact a support executive
        </Link>
        <details ref={historyMenu} className="aura-recent">
          <summary>Recent chats{recent.length > 0 && ` (${recent.length})`}</summary>
          {recent.length ? <ul>{recent.map(chat => {
            const title = chat.turns[0]?.text || chat.draft;
            return <li key={chat.id}><button type="button" onClick={() => switchChat(chat)}>
              {title.length > 80 ? title.slice(0, 77) + '…' : title}
            </button></li>;
          })}</ul> : <p>No recent chats yet.</p>}
        </details>
        <div ref={log} role="log" aria-label="Conversation" tabIndex={0} className="aura-log">
          <div className="aura-intro">
            <Spark />
            <h3 className="font-headline text-3xl">What would you like to explore?</h3>
            <p>Pick a category or type a message like “Show me shampoos for my hair”.</p>
          </div>
          {turns.map(({ text, answer, loading, error, products = [], totalPaise, routines = [], lifestyleTips = [], orderSupport }, index) => (
            <div key={index}>
              <p className="aura-question"><span className="sr-only">You: </span>{text}</p>
              <div className="aura-reply">
                <span className="sr-only">BeAura AI: </span>
                {loading && <p role="status"><span className="aura-thinking">BeAura is thinking…</span></p>}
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
                {orderSupport && (
                  <div className="be-actions mt-3">
                    <Link className="be-button be-secondary" to="/orders" onClick={() => closeDialog()}>My orders</Link>
                    <Link className="be-button be-secondary" to="/help#support-executive" onClick={() => closeDialog()}>Contact support</Link>
                  </div>
                )}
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
            {topics.filter(t => audience === 'men' || t.category !== 'beardcare').map(t => <button key={t.category} type="button" disabled={busy || !consent || !!cooldown}
              className="aura-topic" onClick={() => send(t.label, 'topic')}>{t.label}</button>)}
          </div>
          <label className="aura-consent">
            <input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} aria-describedby="aura-consent-note" />
            <span>I agree to share my message so BeAura can reply.</span>
          </label>
          <p className={consent ? 'sr-only' : 'aura-consent'} id="aura-consent-note">
            BeAura uses Gemini or OpenAI to generate replies.{!consent && ' Tick the box to start.'}
          </p>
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

function assistantHistoryText(turn) {
  const ids = (turn.products ?? []).map(product => product.productId).filter(Number.isSafeInteger);
  const shown = ids.length ? ' Catalogue product IDs shown: ' + ids.join(', ') + '.' : '';
  return turn.answer.slice(0, 500 - shown.length) + shown;
}

export default function AskBeAura({ audience, openRequest }) {
  const [open, setOpen] = useState(Boolean(openRequest));
  const [previousRequest, setPreviousRequest] = useState(openRequest);
  const launcher = useRef(null);

  if (openRequest !== previousRequest) {
    setPreviousRequest(openRequest);
    if (openRequest) setOpen(true);
  }
  return (
    <div className="aura-assistant">
      <button ref={launcher} className="be-button be-magnetic" {...magneticButton} aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <span className="be-chat-launch inline-flex items-center"><Spark /> Ask BeAura AI</span>
      </button>
      <Conversation key={audience} audience={audience} open={open} close={() => {
        setOpen(false);
        launcher.current?.focus();
      }} />
    </div>
  );
}
