// Simple authentication system using localStorage
export interface User {
  id: string;
  name: string;
  email: string;
  role: 'coordinator' | 'shop_key' | 'rigging_key' | 'on_set_key';
  avatar?: string;
}

interface StoredUser extends User {
  passwordHash: string;
}

// Simple password hashing function (for demo purposes - in production use bcrypt or similar)
async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(password + 'dec_salt_2024'); // Add salt
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

// Verify password against hash
async function verifyPassword(password: string, hash: string): Promise<boolean> {
  const passwordHash = await hashPassword(password);
  return passwordHash === hash;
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
    console.log('Auth: saved current user to localStorage:', user.email);
  } else {
    localStorage.removeItem(CURRENT_USER_KEY);
    console.log('Auth: removed current user from localStorage');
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
  
  // Hash the password for security
  const passwordHash = await hashPassword(password);
  
  // Create new user
  const newUser: StoredUser = {
    id: generateId(),
    email,
    passwordHash,
    name,
    role,
  };
  
  users.push(newUser);
  saveUsers(users);
  
  // Remove password hash from returned user object
  const { passwordHash: _, ...userWithoutPassword } = newUser;
  setCurrentUser(userWithoutPassword);
  
  return { user: userWithoutPassword };
}

// Sign in function
export async function signIn(email: string, password: string): Promise<{ user?: User; error?: string }> {
  const users = getUsers();
  
  // Find user by email
  const user = users.find(u => u.email === email);
  if (!user) {
    return { error: 'Invalid email or password' };
  }
  
  // Handle legacy users with plain text passwords
  if ('password' in user) {
    // Migrate legacy user to hashed password
    const legacyUser = user as any;
    if (legacyUser.password === password) {
      const passwordHash = await hashPassword(password);
      const updatedUser: StoredUser = {
        ...legacyUser,
        passwordHash
      };
      delete (updatedUser as any).password; // Remove old password field
      
      // Update storage
      const updatedUsers = users.map(u => u.email === email ? updatedUser : u);
      saveUsers(updatedUsers);
      
      const { passwordHash: _, ...userWithoutPassword } = updatedUser;
      setCurrentUser(userWithoutPassword);
      return { user: userWithoutPassword };
    } else {
      return { error: 'Invalid email or password' };
    }
  }
  
  // Verify hashed password
  const isValidPassword = await verifyPassword(password, user.passwordHash);
  if (!isValidPassword) {
    return { error: 'Invalid email or password' };
  }
  // Remove password hash from returned user object
  const { passwordHash: _, ...userWithoutPassword } = user;
  setCurrentUser(userWithoutPassword);
  
  return { user: userWithoutPassword };
}

// Sign out function
export async function signOut(): Promise<void> {
  // Only remove the current user session, keep everything else
  localStorage.removeItem(CURRENT_USER_KEY);
}