import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useChatDock } from '../contexts/ChatDockContext';
import { readPending, clearPending, wantsResume } from '../lib/pendingTool';
import { claimToolEvents } from '../lib/toolEvents';
import { AI_DRAFT_KEY, AI_DRAFT_VERSION } from '../pages/website/tools/AiTeamPublic';

/**
 * After signup from /alatki/ai-tim: the visitor's question (kept only in their
 * browser) is asked in the Terminal chat with the character they picked — on
 * /terminal?resume=1. Renders nothing. Other tools' drafts are left alone.
 */
export default function PendingAiQuestion() {
  const { currentUser, token } = useAuth();
  const { openChat } = useChatDock();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (!currentUser || location.pathname !== '/terminal' || !wantsResume(location.search)) return;
    const d = readPending(AI_DRAFT_KEY, AI_DRAFT_VERSION);
    if (!d) return;
    clearPending();
    navigate('/terminal', { replace: true });
    if (d.question) {
      openChat?.(d.agent || 'legal', { seed: d.question });
      claimToolEvents('ai-tim', token);
    }
  }, [currentUser, token, location.pathname, location.search, openChat, navigate]);

  return null;
}
