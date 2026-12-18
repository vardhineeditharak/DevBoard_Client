import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';

export function SettingsPage() {
  const { user, refreshUser } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [roleTitle, setRoleTitle] = useState(user?.roleTitle || '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setRoleTitle(user.roleTitle || '');
    }
  }, [user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.patch('/auth/me', { name, roleTitle });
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
        <p className="text-[13px] text-zinc-400 mt-0.5">Update your developer profile details.</p>
      </div>

      <form onSubmit={handleSave} className="bg-[#13141A] border border-[#22242D] rounded-lg p-5 space-y-4">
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
