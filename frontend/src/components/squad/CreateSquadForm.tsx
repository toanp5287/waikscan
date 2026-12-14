import { useState, type FormEvent } from 'react';
import { Plus, UsersThree } from '@phosphor-icons/react';
import type { CreateSquadPayload } from '../../types';

interface CreateSquadFormProps {
  isCreating: boolean;
  onCreate: (payload: CreateSquadPayload) => void;
}

const SIZE_OPTIONS = [
  { value: 2, label: 'Đôi (2)' },
  { value: 3, label: '3 người' },
  { value: 4, label: '4 người' },
  { value: 5, label: '5 người' },
  { value: 6, label: '6 người' },
] as const;

export function CreateSquadForm({
  isCreating,
  onCreate,
}: CreateSquadFormProps) {
  const [name, setName] = useState('');
  const [maxMembers, setMaxMembers] = useState<number>(2);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length < 2) return;
    onCreate({ name: trimmed, maxMembers });
    setName('');
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="glass-card rounded-[24px] p-4 flex flex-col gap-3"
    >
      <div className="flex items-center gap-2">
        <UsersThree className="w-4 h-4 text-emerald-accent" weight="fill" />
        <h2 className="text-[15px] font-semibold text-on-surface">
          Tạo tổ đội mới
        </h2>
      </div>

      <input
        type="text"
        minLength={2}
        maxLength={40}
        required
        placeholder="Tên nhóm (VD: Đôi bạn chạy sáng...)"
        value={name}
        onChange={(e) => setName(e.target.value)}
        className="glass-tile h-12 rounded-2xl px-4 text-[14px] text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:border-emerald-accent"
      />

      <div className="grid grid-cols-5 gap-1.5">
        {SIZE_OPTIONS.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => setMaxMembers(option.value)}
            className={[
              'active:scale-90 transition-transform duration-150 ease-out py-2 px-2 rounded-xl text-[12px] font-medium cursor-pointer',
              maxMembers === option.value
                ? 'bg-emerald-accent/20 border border-emerald-accent/40 text-emerald-soft'
                : 'glass-tile text-on-surface-variant hover:text-on-surface',
            ].join(' ')}
          >
            {option.label}
          </button>
        ))}
      </div>

      <button
        type="submit"
        disabled={isCreating || name.trim().length < 2}
        className="emerald-cta-glow active:scale-90 transition-transform duration-150 ease-out h-12 rounded-full bg-emerald-accent text-on-emerald-accent text-[15px] font-semibold inline-flex items-center justify-center gap-2 hover:opacity-95 disabled:opacity-50 cursor-pointer"
      >
        <Plus className="w-4 h-4" weight="bold" />
        <span>{isCreating ? 'Đang tạo nhóm...' : 'Tạo nhóm & Lấy mã mời'}</span>
      </button>
    </form>
  );
}
