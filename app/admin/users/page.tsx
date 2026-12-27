import { RoleControls } from '@/components/admin/admin-controls'
import { Badge } from '@/components/ui/badge'
import { requireStaff } from '@/lib/auth'
import { listUsers } from '@/lib/data/admin'
import { formatDate } from '@/lib/format'

export default async function AdminUsersPage() {
  const ctx = await requireStaff()
  const users = await listUsers()

  return (
    <div>
      <h2 className="font-display text-xl font-bold">Users & roles</h2>
      <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
        Roles are stored server-side in <code className="rounded bg-muted px-1">user_roles</code> and enforced by row level
        security. Users can never assign themselves a role — only admins can change them, and you cannot remove your own
        admin role.
      </p>

      {!ctx.isAdmin && (
        <p className="mt-4 rounded-xl border border-warning/30 bg-warning-soft px-3.5 py-2.5 text-sm text-warning">
          You are signed in as a moderator. Role management is read-only for moderators.
        </p>
      )}

      <div className="mt-5 overflow-x-auto rounded-2xl border border-border bg-card">
        <table className="w-full min-w-[44rem] text-sm">
          <thead>
            <tr className="border-b border-border text-left text-xs tracking-wide text-muted-foreground uppercase">
              <th className="p-3.5 font-semibold">User</th>
              <th className="p-3.5 font-semibold">Joined</th>
              <th className="p-3.5 font-semibold">Current roles</th>
              <th className="p-3.5 text-right font-semibold">Grant / revoke</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id} className="border-b border-border last:border-b-0">
                <td className="p-3.5">
                  <p className="font-medium">{user.display_name ?? 'Unnamed user'}</p>
                  <p className="text-xs text-muted-foreground">
                    {user.onboarding_completed ? 'Onboarded' : 'Onboarding incomplete'} · {user.preferred_language.toUpperCase()}
                  </p>
                </td>
                <td className="p-3.5 text-xs text-muted-foreground">{formatDate(user.created_at)}</td>
                <td className="p-3.5">
                  <div className="flex flex-wrap gap-1.5">
                    {user.roles.length > 0 ? (
                      user.roles.map((role) => (
                        <Badge key={role} tone={role === 'admin' ? 'primary' : role === 'moderator' ? 'warning' : 'neutral'}>
                          {role}
                        </Badge>
                      ))
                    ) : (
                      <span className="text-xs text-muted-foreground">Member</span>
                    )}
                  </div>
                </td>
                <td className="p-3.5">
                  <RoleControls userId={user.id} roles={user.roles} disabled={!ctx.isAdmin} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {users.length === 0 && <p className="mt-4 text-sm text-muted-foreground">No user profiles yet.</p>}
    </div>
  )
}
