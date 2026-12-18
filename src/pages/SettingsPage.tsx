import React, { useEffect, useState } from 'react';
import { Dices } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { UserAvatar } from '../components/UserAvatar';

function randomAvatarSeed() {
  return `dev-${Math.random().toString(36).slice(2, 10)}`;
}

export function SettingsPage() {
  const { user, refreshUser } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [roleTitle, setRoleTitle] = useState(user?.roleTitle || '');
  const [avatarSeed, setAvatarSeed] = useState(user?.avatar || user?.email || '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setRoleTitle(user.roleTitle || '');
      setAvatarSeed(user.avatar || user.email || user.name || '');
    }
  }, [user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.patch('/auth/me', { name, roleTitle, avatar: avatarSeed });
      await refreshUser();
      toast.success('Profile updated');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5 max-w-2xl mx-auto">
      <div>
        <h1 className="text-xl font-semibold text-zinc-100 tracking-tight">Settings</h1>
        <p className="text-[13px] text-zinc-400 mt-0.5">Customize your developer profile and Blobatar avatar.</p>
      </div>

      <form onSubmit={handleSave} className="bg-[#13141A] border border-[#22242D] rounded-lg p-5 space-y-5">
        {/* Avatar Preview & Randomizer */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#22242D]">
          <div className="flex items-center gap-4">
            <UserAvatar user={user} seed={avatarSeed} size={64} animate />
            <div>
              <p className="text-sm font-medium text-zinc-100">{name || user?.name}</p>
              <p className="text-xs text-zinc-500 font-mono mt-0.5">seed: {avatarSeed}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setAvatarSeed(randomAvatarSeed())}
            className="btn-press px-3 py-1.5 bg-[#191B22] hover:bg-[#22242D] border border-[#22242D] text-zinc-200 text-xs font-medium rounded-md inline-flex items-center gap-1.5"
          >
            <Dices className="w-3.5 h-3.5 text-blue-400" />
            Randomize avatar
          </button>
        </div>

        <div>
          <label className="block text-xs font-medium text-zinc-300 mb-1">Full name</label>
          <input
            required
            minLength={2}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full bg-[#09090B] border border-[#22242D] rounded-md px-3 py-2 text-[13px] text-zinc-100 focus:outline-none focus:border-blue-500"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-zinc-300 mb-1">Email</label>
          <input
            disabled
            value={user?.email || ''}
            className="w-full bg-[#0E0F13] border border-[#22242D] rounded-md px-3 py-2 text-[13px] text-zinc-500"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-zinc-300 mb-1">Role</label>
          <input
            value={roleTitle}
            onChange={(e) => setRoleTitle(e.target.value)}
            className="w-full bg-[#09090B] border border-[#22242D] rounded-md px-3 py-2 text-[13px] text-zinc-100 focus:outline-none focus:border-blue-500"
          />
        </div>
        <button
          type="submit"
          disabled={saving}
          className="btn-press px-4 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium rounded-md"
        >
          {saving ? 'Saving...' : 'Save changes'}
        </button>
      </form>
    </div>
  );
}
