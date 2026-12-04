import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../../contexts/AuthContext';
import TerminalShell from '../../../components/terminal/TerminalShell';
import PublicToolPage from '../../website/tools/PublicToolPage';
import { getTool } from '../../../data/publicTools';
import { readPending, clearPending, wantsResume, continueInTerminal } from '../../../lib/pendingTool';
import { trackTool, claimToolEvents } from '../../../lib/toolEvents';

/**
 * One calculator, two surfaces (tasks/public-tools-plan.md, principle 9):
 *   surface="terminal" — inside the Terminal (TerminalShell); print/PDF prints;
 *                        `?resume=1` restores a draft the visitor started publicly.
 *   surface="public"   — /alatki/<slug> (PublicToolPage); the full result is free;
 *                        print/PDF keeps the draft in this browser and continues
 *                        in the Terminal (through free signup when logged out).
 * Nothing the user types is ever sent to the server from here.
 */
export function CalculatorShell({ surface, toolId, children }) {
  return surface === 'public'
    ? <PublicToolPage toolId={toolId}>{children}</PublicToolPage>
    : <TerminalShell>{children}</TerminalShell>;
}

export function useCalculatorSurface({ surface, toolId, version, getInputs, applyInputs, hasInput }) {
  const isPublic = surface === 'public';
  const { currentUser, token } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [restored, setRestored] = useState(false);
  const applyRef = useRef(applyInputs);
  applyRef.current = applyInputs;

  // Terminal: restore what the visitor typed on the public page (once).
  useEffect(() => {
    if (isPublic || !wantsResume(location.search)) return;
    const inputs = readPending(toolId, version);
    if (inputs) {
      applyRef.current(inputs);
      setRestored(true);
      claimToolEvents(toolId, token);
    }
    clearPending();
    navigate(location.pathname, { replace: true }); // drop ?resume=1
  }, [isPublic, toolId, version, token, location.pathname, location.search, navigate]);

  // Public: funnel steps — 'start' on the first change of any input, 'complete'
  // once a result shows. Only the step name is sent, never the values.
  const inputsKey = JSON.stringify(getInputs());
  const firstKey = useRef(inputsKey);
  useEffect(() => {
    if (isPublic && inputsKey !== firstKey.current) trackTool(toolId, 'start');
  }, [isPublic, inputsKey, toolId]);
  useEffect(() => { if (isPublic && hasInput) trackTool(toolId, 'complete'); }, [isPublic, hasInput, toolId]);

  const onPrint = useCallback(() => {
    if (!isPublic) { window.print(); return; }
    continueInTerminal({
      tool: toolId,
      version,
      inputs: getInputs(),
      terminalPath: getTool(toolId)?.terminalPath,
      loggedIn: !!currentUser,
      navigate,
    });
  }, [isPublic, toolId, version, getInputs, currentUser, navigate]);

  return {
    isPublic,
    restored,
    onPrint,
    printLabel: isPublic ? (currentUser ? 'Отвори во Терминалот за печатење / PDF' : 'Печати / PDF — бесплатна регистрација') : 'Печати / зачувај PDF',
  };
}
