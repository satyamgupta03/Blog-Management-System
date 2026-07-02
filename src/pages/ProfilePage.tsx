import { useState, useEffect } from 'react';
import { User, Mail, BookOpen, Edit3, Save, X, Key, Image } from 'lucide-react';
import { usersApi } from '../api/users';
import { useAuth } from '../context/AuthContext';
import type { UpdateProfileRequest } from '../types';
import toast from 'react-hot-toast';

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const [editing, setEditing] = useState(false);
  const [changingPw, setChangingPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState<UpdateProfileRequest>({});
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (user) {
      setForm({ email: user.email, firstName: user.firstName, lastName: user.lastName, bio: user.bio || '', avatarUrl: user.avatarUrl || '' });
    }
  }, [user]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await usersApi.updateMe(form);
      await refreshUser();
      setEditing(false);
      toast.success('Profile updated!');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to update profile');
    } finally { setLoading(false); }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const e2: Record<string, string> = {};
    if (!pwForm.currentPassword) e2.currentPassword = 'Required';
    if (!pwForm.newPassword || pwForm.newPassword.length < 6) e2.newPassword = 'Min 6 characters';
    if (pwForm.newPassword !== pwForm.confirm) e2.confirm = 'Passwords do not match';
    if (Object.keys(e2).length) { setErrors(e2); return; }
    setLoading(true);
    try {
      await usersApi.updateMe({ currentPassword: pwForm.currentPassword, newPassword: pwForm.newPassword });
      setChangingPw(false);
      setPwForm({ currentPassword: '', newPassword: '', confirm: '' });
      setErrors({});
      toast.success('Password changed!');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to change password');
    } finally { setLoading(false); }
  };

  if (!user) return null;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="font-serif text-2xl font-bold text-gray-900 mb-6">Your Profile</h1>

      <div className="card overflow-hidden mb-6">
        {/* Profile header */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-800 p-6">
          <div className="flex items-end gap-4">
            <div className="w-20 h-20 rounded-full border-4 border-white shadow-lg overflow-hidden bg-blue-500 flex items-center justify-center">
              {user.avatarUrl ? (
                <img src={user.avatarUrl} alt={user.username} className="w-full h-full object-cover" />
              ) : (
                <span className="text-white text-3xl font-bold">{user.firstName[0].toUpperCase()}</span>
              )}
            </div>
            <div className="text-white pb-1">
              <h2 className="text-xl font-bold">{user.firstName} {user.lastName}</h2>
              <p className="text-blue-200 text-sm">@{user.username}</p>
              <div className="flex gap-2 mt-2">
                {user.roles.map(r => (
                  <span key={r} className="bg-white/20 text-white text-xs px-2 py-0.5 rounded-full">{r}</span>
                ))}
              </div>
            </div>
            <button onClick={() => setEditing(!editing)}
              className="ml-auto flex items-center gap-1.5 bg-white/20 hover:bg-white/30 text-white text-sm px-3 py-1.5 rounded-lg transition-colors">
              <Edit3 className="w-3.5 h-3.5" /> {editing ? 'Cancel' : 'Edit'}
            </button>
          </div>
        </div>

        {/* Profile info / Edit form */}
        <div className="p-6">
          {editing ? (
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="form-label">First Name</label>
                  <input type="text" className="form-input" value={form.firstName || ''}
                    onChange={e => setForm(f => ({ ...f, firstName: e.target.value }))} />
                </div>
                <div>
                  <label className="form-label">Last Name</label>
                  <input type="text" className="form-input" value={form.lastName || ''}
                    onChange={e => setForm(f => ({ ...f, lastName: e.target.value }))} />
                </div>
              </div>
              <div>
                <label className="form-label">Email</label>
                <input type="email" className="form-input" value={form.email || ''}
                  onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div>
                <label className="form-label">Bio</label>
                <textarea className="form-input resize-none" rows={3} placeholder="Tell us about yourself..."
                  value={form.bio || ''} onChange={e => setForm(f => ({ ...f, bio: e.target.value }))} />
              </div>
              <div>
                <label className="form-label flex items-center gap-1.5"><Image className="w-4 h-4" /> Avatar URL</label>
                <input type="url" className="form-input" placeholder="https://..."
                  value={form.avatarUrl || ''} onChange={e => setForm(f => ({ ...f, avatarUrl: e.target.value }))} />
              </div>
              <div className="flex gap-3">
                <button type="submit" disabled={loading} className="btn-primary flex items-center gap-1.5">
                  <Save className="w-4 h-4" /> {loading ? 'Saving...' : 'Save Changes'}
                </button>
                <button type="button" onClick={() => setEditing(false)} className="btn-secondary flex items-center gap-1.5">
                  <X className="w-4 h-4" /> Cancel
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-3 text-sm text-gray-700">
                <Mail className="w-4 h-4 text-gray-400" />
                <span>{user.email}</span>
              </div>
              {user.bio && (
                <div className="flex items-start gap-3 text-sm text-gray-700">
                  <BookOpen className="w-4 h-4 text-gray-400 mt-0.5" />
                  <span className="leading-relaxed">{user.bio}</span>
                </div>
              )}
              <div className="flex items-center gap-3 text-sm text-gray-500">
                <User className="w-4 h-4 text-gray-400" />
                <span>Member since {new Date(user.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Change password */}
      <div className="card p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Key className="w-5 h-5 text-gray-400" />
            <h3 className="font-semibold text-gray-900">Password</h3>
          </div>
          <button onClick={() => { setChangingPw(!changingPw); setErrors({}); }}
            className="text-sm text-blue-600 hover:underline">
            {changingPw ? 'Cancel' : 'Change password'}
          </button>
        </div>
        {changingPw ? (
          <form onSubmit={handleChangePassword} className="space-y-3">
            <div>
              <label className="form-label">Current Password</label>
              <input type="password" className={`form-input ${errors.currentPassword ? 'border-red-500' : ''}`}
                value={pwForm.currentPassword} onChange={e => setPwForm(f => ({ ...f, currentPassword: e.target.value }))} />
              {errors.currentPassword && <p className="text-xs text-red-600 mt-1">{errors.currentPassword}</p>}
            </div>
            <div>
              <label className="form-label">New Password</label>
              <input type="password" className={`form-input ${errors.newPassword ? 'border-red-500' : ''}`}
                value={pwForm.newPassword} onChange={e => setPwForm(f => ({ ...f, newPassword: e.target.value }))} />
              {errors.newPassword && <p className="text-xs text-red-600 mt-1">{errors.newPassword}</p>}
            </div>
            <div>
              <label className="form-label">Confirm New Password</label>
              <input type="password" className={`form-input ${errors.confirm ? 'border-red-500' : ''}`}
                value={pwForm.confirm} onChange={e => setPwForm(f => ({ ...f, confirm: e.target.value }))} />
              {errors.confirm && <p className="text-xs text-red-600 mt-1">{errors.confirm}</p>}
            </div>
            <button type="submit" disabled={loading} className="btn-primary text-sm">
              {loading ? 'Changing...' : 'Change Password'}
            </button>
          </form>
        ) : (
          <p className="text-sm text-gray-500">Last updated: never (use the link above to change your password)</p>
        )}
      </div>
    </div>
  );
}
