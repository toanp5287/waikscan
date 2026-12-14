import { useState, type FormEvent } from 'react';
import { Key } from '@phosphor-icons/react';
import type { JoinSquadPayload } from '../../types';

interface JoinSquadFormProps {
  isJoining: boolean;
  onJoin: (payload: JoinSquadPayload) => void;
}

export function JoinSquadForm({ isJoining, onJoin }: JoinSquadFormProps) {
  const [inviteCode, setInviteCode] = useState('');

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleaned = inviteCode.trim().toUpperCase();
    if (cleaned.length !== 6) return;
    onJoin({ inviteCode: cleaned });
    setInviteCode('');
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="glass-card rounded-[24px] p-4 flex flex-col gap-3"
    >
      <div className="flex items-center gap-2">
        <Key className="w-4 h-4 text-calorie-orange" weight="fill" />
        <h2 className="text-[15px] font-semibold text-on-surface">
          Tham gia bằng mã mời
        </h2>
      </div>

      <div className="flex items-center gap-2">
        <input
          type="text"
          maxLength={6}
          required
          placeholder="MÃ 6 KÝ TỰ"
          value={inviteCode}
          onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
          className="glass-tile flex-1 h-12 rounded-2xl px-4 font-mono text-[15px] tracking-[0.2em] uppercase text-on-surface placeholder:text-on-surface-variant/60 placeholder:tracking-normal focus:outline-none focus:border-emerald-accent"
        />
        <button
          type="submit"
          disabled={isJoining || inviteCode.trim().length !== 6}
          className="active:scale-90 transition-transform duration-150 ease-out h-12 px-5 rounded-full bg-primary-button text-on-primary-button text-[14px] font-semibold hover:opacity-95 disabled:opacity-40 shrink-0 cursor-pointer"
        >
          {isJoining ? '...' : 'Tham gia'}
        </button>
      </div>
    </form>
  );
}
