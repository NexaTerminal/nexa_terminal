import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import PublicLayout from '../../../components/website/PublicLayout';
import SEOHelmet from '../../../components/seo/SEOHelmet';
import { webPage, breadcrumbList, faqPage } from '../../../components/seo/schemaGraph';
import { useAuth } from '../../../contexts/AuthContext';
import { AI_AGENTS } from '../../../config/aiAgents';
import { HUB, getTool } from '../../../data/publicTools';
import { AI_SAMPLES, AI_SAMPLE_AGENTS } from '../../../data/aiSamples';
import { continueInTerminal, sweepPending } from '../../../lib/pendingTool';
import { trackTool } from '../../../lib/toolEvents';
import { toolImage } from '../../../data/toolImages';
import ToolHero from './ToolHero';
import styles from './PublicTools.module.css';

const TOOL = getTool('ai-tim');
const AGENTS = AI_SAMPLE_AGENTS.map((k) => AI_AGENTS.find((a) => a.key === k)).filter(Boolean);
export const AI_DRAFT_KEY = 'ai-tim';
export const AI_DRAFT_VERSION = 1;
const MAX_LEN = 1000;

/**
 * /alatki/ai-tim — AI Тим taste page (principle 6: no free AI for non-users).
 * Character cards + sample conversations written in advance (data/aiSamples.js).
 * The question box keeps the question in this browser only, sends the visitor
 * through free signup, and PendingAiQuestion asks it in the Terminal chat.
 * This page never calls an AI endpoint.
 */
export default function AiTeamPublic() {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  // /alatki/ai-tim#<agent key> (from the „Алатки" menu) opens that character.
  const fromHash = () => { const k = window.location.hash.slice(1); return AGENTS.some((a) => a.key === k) ? k : (AGENTS[0]?.key || 'legal'); };
  const [agent, setAgent] = useState(fromHash);
  const [question, setQuestion] = useState('');
  const [open, setOpen] = useState(fromHash);
  const { hash } = useLocation();
  useEffect(() => { const k = fromHash(); setOpen(k); setAgent(k); }, [hash]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { sweepPending(); trackTool('ai-tim', 'view'); }, []);
  const current = AGENTS.find((a) => a.key === agent);

  const ask = (e) => {
    e.preventDefault();
    const q = question.trim();
    if (!q) return;
    continueInTerminal({
      tool: 'ai-tim',
      key: AI_DRAFT_KEY,
      version: AI_DRAFT_VERSION,
      maxAge: 24 * 60 * 60 * 1000,
      inputs: { agent, question: q.slice(0, MAX_LEN) },
      terminalPath: TOOL.terminalPath,
      loggedIn: !!currentUser,
      navigate,
    });
  };

  const heroImage = toolImage('group:ai-tim');
  return (
    <PublicLayout>
      <SEOHelmet
        title={TOOL.title}
        description={TOOL.description}
        canonical={TOOL.path}
        locale="mk_MK"
        {...(heroImage ? { ogImage: heroImage.og, ogImageAlt: heroImage.alt, ogImageWidth: heroImage.ogW, ogImageHeight: heroImage.ogH } : {})}
        jsonLd={[
          webPage({ url: `https://nexa.mk${TOOL.path}`, name: TOOL.title, description: TOOL.description }),
          breadcrumbList([['Nexa', '/'], ['Алатки', HUB.path], ['AI Тим', TOOL.path]]),
          faqPage(TOOL.faq),
        ]}
      />
      <section className={styles.wrap}>
        <div className={styles.container}>
          <ToolHero
            crumbs={[['Nexa', '/'], ['Алатки', HUB.path], ['AI Тим']]}
            eyebrow="Алатки"
            title={TOOL.h1}
            lead={TOOL.lead}
            note="Примерите се отворени за сите. Прашањата се дел од бесплатната сметка — Вашето прашање го чуваме во овој прелистувач и веднаш го поставуваме по регистрацијата."
            image={heroImage}
          />

          <div className={styles.agents}>
            {AGENTS.map((a) => (
              <button key={a.key} type="button" className={open === a.key ? styles.agentOn : styles.agent} onClick={() => { setOpen(a.key); setAgent(a.key); }}>
                <img src={a.photo} alt="" />
                <span><strong>{a.name}</strong><em>{a.role}</em></span>
              </button>
            ))}
          </div>

          {AGENTS.filter((a) => a.key === open).map((a) => (
            <section key={a.key} className={styles.agentPanel}>
              <p className={styles.agentBio}>{a.bio}</p>
              <h2>Пример разговори со {a.name}</h2>
              {(AI_SAMPLES[a.key] || []).map((s) => (
                <div key={s.q} className={styles.sample}>
                  <p className={styles.sampleQ}>{s.q}</p>
                  <div className={styles.sampleA}>
                    <span className={styles.sampleWho}>{a.name} · AI</span>
                    {s.a.split('\n\n').map((para) => <p key={para.slice(0, 30)}>{para}</p>)}
                  </div>
                </div>
              ))}
            </section>
          ))}

          <form className={styles.askBox} onSubmit={ask}>
            <label htmlFor="ai-q">Поставете прашање на {current?.name}</label>
            <textarea
              id="ai-q"
              rows={3}
              maxLength={MAX_LEN}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder={current?.starters?.[0] || 'Напишете го Вашето прашање…'}
            />
            <div className={styles.askRow}>
              <button type="submit" className={styles.cta} disabled={!question.trim()}>
                {currentUser ? `Прашајте во Терминалот` : 'Испрати — бесплатна регистрација'}
              </button>
              <span>Прашањето не се испраќа до Nexa пред да се регистрирате.</span>
            </div>
          </form>

          {TOOL.explanation.map((sec) => (
            <section key={sec.h} className={styles.prose}>
              <h2>{sec.h}</h2>
              {sec.p.map((p) => <p key={p.slice(0, 40)}>{p}</p>)}
            </section>
          ))}

          <section className={styles.prose}>
            <h2>Најчести прашања</h2>
            {TOOL.faq.map((f) => (
              <details key={f.q} className={styles.faq}>
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </section>

          <p className={styles.note}>Примерите се информативни и не се правен, даночен или осигурителен совет за Вашиот конкретен случај.</p>
        </div>
      </section>
    </PublicLayout>
  );
}
