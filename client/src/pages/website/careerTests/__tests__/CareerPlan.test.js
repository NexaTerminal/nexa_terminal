import { render, screen, fireEvent } from '@testing-library/react';
import { savePending } from '../../../../lib/pendingTool';
import CareerPlan from '../../../terminal/CareerPlan';
import results from './results.fixture.json';

let mockTest = 'biznis';
const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({
  Link: ({ children, to }) => <a href={to}>{children}</a>,
  useParams: () => ({ test: mockTest }),
  useLocation: () => ({ search: '?resume=1', pathname: `/terminal/plan/${mockTest}` }),
  useNavigate: () => mockNavigate,
}), { virtual: true });
jest.mock('../../../../contexts/AuthContext', () => ({ useAuth: () => ({ token: null }) }));
jest.mock('../../../../components/terminal/TerminalShell', () => ({ children }) => <div>{children}</div>);

beforeEach(() => { localStorage.clear(); });

test('30-day plan is restored after signup; another idea can be chosen', () => {
  mockTest = 'biznis';
  savePending('test-biznis', 1, { result: results.biznis });
  render(<CareerPlan />);
  expect(screen.getByRole('heading', { level: 2 }).textContent).toBe(results.biznis.main[0].title);
  expect(screen.getAllByText(/^Недела \d/)).toHaveLength(4);
  const other = results.biznis.surprise[0];
  fireEvent.change(screen.getByRole('combobox'), { target: { value: String(other.id) } });
  expect(screen.getByRole('heading', { level: 2 }).textContent).toBe(other.title);
  expect(mockNavigate).toHaveBeenCalledWith('/terminal/plan/biznis', { replace: true });
});
test('90-day plan', () => {
  mockTest = 'rabota';
  savePending('test-rabota', 1, { result: results.rabota });
  render(<CareerPlan />);
  expect(screen.getByRole('heading', { level: 2 }).textContent).toBe(results.rabota.main.label);
  expect(screen.getByText('Ден 61–90')).toBeTruthy();
});
test('without a result it offers the tests; an unknown address does not break', () => {
  for (const t of ['biznis', 'constructor']) {
    mockTest = t;
    const { unmount } = render(<CareerPlan />);
    expect(screen.getByText('Тука ќе биде Вашиот план')).toBeTruthy();
    unmount();
  }
});
