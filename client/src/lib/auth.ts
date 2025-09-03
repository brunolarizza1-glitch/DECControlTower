// Simple authentication system using localStorage
export interface User {
  id: string;
  name: string;
  email: string;
  role: 'coordinator' | 'shop_key' | 'rigging_key' | 'on_set_key';
  avatar?: string;
}

interface StoredUser extends User {
  password: string;
}

const USERS_KEY = 'dec_users';
const CURRENT_USER_KEY = 'dec_current_user';

// Get all users from localStorage
function getUsers(): StoredUser[] {
  const users = localStorage.getItem(USERS_KEY);
  return users ? JSON.parse(users) : [];
}

// Save users to localStorage
function saveUsers(users: StoredUser[]) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

// Get current user
export function getCurrentUser(): User | null {
  const userStr = localStorage.getItem(CURRENT_USER_KEY);
  return userStr ? JSON.parse(userStr) : null;
}

// Set current user
function setCurrentUser(user: User | null) {
  if (user) {
    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user));
  } else {
    localStorage.removeItem(CURRENT_USER_KEY);
  }
}

// Generate simple ID
function generateId(): string {
  return Math.random().toString(36).substr(2, 9);
}

// Sign up function
export async function signUp(email: string, password: string, name: string, role: User['role']): Promise<{ user?: User; error?: string }> {
  const users = getUsers();
  
  // Check if user already exists
  if (users.find(u => u.email === email)) {
    return { error: 'User already exists with this email' };
  }
  
  // Create new user
  const newUser: StoredUser = {
    id: generateId(),
    email,
    password, // In production, this should be hashed
    name,
    role,
  };
  
  users.push(newUser);
  saveUsers(users);
  
  // Remove password from returned user object
  const { password: _, ...userWithoutPassword } = newUser;
  setCurrentUser(userWithoutPassword);
  
  return { user: userWithoutPassword };
}

// Sign in function
export async function signIn(email: string, password: string): Promise<{ user?: User; error?: string }> {
  const users = getUsers();
  console.log('Auth: checking users in storage:', users);
  const user = users.find(u => u.email === email && u.password === password);
  
  if (!user) {
    console.log('Auth: no matching user found for', email);
    return { error: 'Invalid email or password' };
  }
  
  console.log('Auth: user found, signing in:', user.email);
  // Remove password from returned user object
  const { password: _, ...userWithoutPassword } = user;
  setCurrentUser(userWithoutPassword);
  
  return { user: userWithoutPassword };
}

// Sign out function
export async function signOut(): Promise<void> {
  // Only remove the current user session, keep everything else
  localStorage.removeItem(CURRENT_USER_KEY);
}