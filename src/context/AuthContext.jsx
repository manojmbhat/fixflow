import { createContext, useContext, useState } from 'react';
import { DEMO_USERS } from '../mock/seedData';

const AUTH_STORAGE_KEY = 'fixflow_auth_v1';

const AuthContext = createContext(null);

function loadInitialUser() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.role && DEMO_USERS[parsed.role]) {
        return parsed;
      }
    }
  } catch {
    // Ignore storage error
  }
  return DEMO_USERS.citizen;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(loadInitialUser);

  const persistUser = (nextUser) => {
    setUser(nextUser);
    try {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(nextUser));
    } catch {
      // Ignore storage error
    }
  };

  const switchRole = (roleId) => {
    const template = DEMO_USERS[roleId] || DEMO_USERS.citizen;
    persistUser(template);
  };

  const loginDemo = (roleId, customEmail) => {
    const template = DEMO_USERS[roleId] || DEMO_USERS.citizen;
    persistUser({
      ...template,
      email: customEmail?.trim() || template.email,
    });
  };

  const registerDemo = ({ name, email, role }) => {
    const base = DEMO_USERS[role] || DEMO_USERS.citizen;
    persistUser({
      ...base,
      name: name.trim() || base.name,
      email: email.trim() || base.email,
    });
  };

  return (
    <AuthContext.Provider value={{ user, switchRole, loginDemo, registerDemo }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
