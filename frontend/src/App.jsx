import { useEffect, useState } from "react";
import axios from "axios";
import {
  Activity, Bell, CheckCircle2, ChevronDown, ClipboardList,
  LayoutDashboard, LogOut, Mail, Menu, MessageCircle, Plus,
  Search, Settings, Sparkles, Users, X, Lock, ArrowRight,
} from "lucide-react";
import "./App.css";

const api = axios.create({
  baseURL: "http://localhost:5000/api",
  withCredentials: true,
});

const navItems = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "tasks", label: "Tasks", icon: ClipboardList },
  { id: "messages", label: "Messages", icon: MessageCircle },
  { id: "users", label: "Users", icon: Users, adminOnly: true },
];

function App() {
  const [user, setUser] = useState(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [authMode, setAuthMode] = useState("login");
  const [activePage, setActivePage] = useState("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [tasks, setTasks] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [taskForm, setTaskForm] = useState({
    title: "", description: "", priority: "Medium",
    status: "Pending", dueDate: "", assignedTo: "",
  });

  useEffect(() => {
    api.get("/users/profile")
      .then((res) => setUser(res.data.user))
      .catch(() => setUser(null))
      .finally(() => setCheckingSession(false));
  }, []);

  useEffect(() => {
    if (user) loadWorkspace();
  }, [user]);

  const loadWorkspace = async () => {
    setLoading(true);
    try {
      const taskResponse = await api.get("/tasks");
      setTasks(taskResponse.data.tasks || []);
      if (user.role === "Admin") {
        const userResponse = await api.get("/users");
        setUsers(userResponse.data.users || []);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load workspace");
    } finally {
      setLoading(false);
    }
  };

  const handleAuth = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    const payload = Object.fromEntries(new FormData(event.currentTarget).entries());
    try {
      const endpoint = authMode === "login" ? "/auth/login" : "/auth/register";
      const res = await api.post(endpoint, payload);
      if (authMode === "register") {
        setAuthMode("login");
        setNotice("Account created. Sign in to continue.");
      } else {
        setUser(res.data.user);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Unable to complete request");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try { await api.post("/auth/logout"); } finally {
      setUser(null); setTasks([]); setUsers([]); setActivePage("dashboard");
    }
  };

  const handleCreateTask = async (event) => {
    event.preventDefault();
    setError("");
    try {
      await api.post("/tasks", { ...taskForm, assignedTo: taskForm.assignedTo || undefined });
      setShowTaskModal(false);
      setTaskForm({ title: "", description: "", priority: "Medium", status: "Pending", dueDate: "", assignedTo: "" });
      setNotice("Task created successfully");
      loadWorkspace();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to create task");
    }
  };

  const updateTaskStatus = async (task, status) => {
    try {
      await api.put(`/tasks/${task._id}`, { status });
      loadWorkspace();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to update task");
    }
  };

  if (checkingSession) {
    return <div className="loading-screen"><div className="brand-mark"><Sparkles size={24} /></div></div>;
  }

  if (!user) {
    return <AuthScreen mode={authMode} setMode={setAuthMode} onSubmit={handleAuth} loading={loading} error={error} notice={notice} />;
  }

  const pending = tasks.filter((task) => task.status === "Pending").length;
  const inProgress = tasks.filter((task) => task.status === "In Progress").length;
  const completed = tasks.filter((task) => task.status === "Completed").length;

  return (
    <div className="workspace">
      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <div className="sidebar-brand">
          <div className="brand-mark"><Sparkles size={20} /></div>
          <span>PulseWorks <b>AI</b></span>
          <button className="sidebar-close" onClick={() => setSidebarOpen(false)}><X size={18} /></button>
        </div>
        <nav className="sidebar-nav">
          {navItems.filter((item) => !item.adminOnly || user.role === "Admin").map((item) => {
            const Icon = item.icon;
            return <button key={item.id} className={activePage === item.id ? "nav-active" : ""} onClick={() => { setActivePage(item.id); setSidebarOpen(false); }}><Icon size={19} /><span>{item.label}</span></button>;
          })}
        </nav>
        <div className="sidebar-bottom">
          <button onClick={() => setActivePage("settings")} className={activePage === "settings" ? "nav-active" : ""}><Settings size={19} /><span>Settings</span></button>
          <button onClick={handleLogout} className="logout-button"><LogOut size={19} /><span>Log out</span></button>
        </div>
      </aside>
      {sidebarOpen && <button className="sidebar-overlay" aria-label="Close menu" onClick={() => setSidebarOpen(false)} />}
      <main className="main-area">
        <header className="topbar">
          <button className="menu-button" onClick={() => setSidebarOpen(true)}><Menu size={21} /></button>
          <div className="topbar-search"><Search size={18} /><input aria-label="Search tasks" placeholder="Search tasks..." /></div>
          <div className="topbar-actions">
            <button className="icon-button" aria-label="Notifications"><Bell size={19} /><span className="notification-dot" /></button>
            <div className="profile-chip"><div className="avatar">{user.name?.charAt(0).toUpperCase()}</div><div><strong>{user.name}</strong><span>{user.role}</span></div><ChevronDown size={16} /></div>
          </div>
        </header>
        <div className="page-content">
          {notice && <div className="notice"><CheckCircle2 size={18} />{notice}<button onClick={() => setNotice("")}><X size={16} /></button></div>}
          {error && <div className="error-banner"><span>{error}</span><button onClick={() => setError("")}><X size={16} /></button></div>}
          {activePage === "dashboard" && (
            <>
              <div className="page-heading"><div><p>Overview</p><h1>Welcome back, {user.name?.split(" ")[0]}</h1></div><button className="primary-button" onClick={() => setShowTaskModal(true)}><Plus size={18} />New Task</button></div>
              <div className="stat-grid">
                <StatCard label="Total Tasks" value={tasks.length} icon={ClipboardList} tone="blue" />
                <StatCard label="Pending" value={pending} icon={Activity} tone="amber" />
                <StatCard label="In Progress" value={inProgress} icon={Sparkles} tone="purple" />
                <StatCard label="Completed" value={completed} icon={CheckCircle2} tone="green" />
              </div>
              <section className="panel recent-panel">
                <div className="panel-heading"><div><h2>Recent Tasks</h2><p>Your latest workspace activity</p></div><button onClick={() => setActivePage("tasks")}>View all</button></div>
                <TaskTable tasks={tasks.slice(0, 6)} onStatusChange={updateTaskStatus} />
              </section>
            </>
          )}
          {activePage === "tasks" && <><div className="page-heading"><div><p>Workspace</p><h1>Tasks</h1></div><button className="primary-button" onClick={() => setShowTaskModal(true)}><Plus size={18} />New Task</button></div><section className="panel"><TaskTable tasks={tasks} onStatusChange={updateTaskStatus} /></section></>}
          {activePage === "users" && <><div className="page-heading"><div><p>Administration</p><h1>Team Members</h1></div></div><section className="panel"><div className="user-grid">{users.map((member) => <article className="user-card" key={member._id}><div className="avatar large">{member.name?.charAt(0).toUpperCase()}</div><div><h3>{member.name}</h3><p>{member.email}</p></div><span className={member.isActive ? "status-pill active" : "status-pill"}>{member.isActive ? "Active" : "Inactive"}</span><span className="role-pill">{member.role}</span></article>)}</div></section></>}
          {activePage === "messages" && <><div className="page-heading"><div><p>Collaboration</p><h1>Messages</h1></div></div><section className="panel empty-panel"><MessageCircle size={32} /><h2>No private chats yet</h2><p>Open a task to start an authorized team conversation.</p></section></>}
          {activePage === "settings" && <><div className="page-heading"><div><p>Preferences</p><h1>Settings</h1></div></div><section className="panel settings-panel"><div><h2>Account</h2><p>Name</p><strong>{user.name}</strong></div><div><p>Email</p><strong>{user.email}</strong></div><div><p>Role</p><strong>{user.role}</strong></div></section></>}
        </div>
      </main>
      {showTaskModal && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && setShowTaskModal(false)}><form className="modal" onSubmit={handleCreateTask}>
        <div className="modal-heading"><div><p>Workspace task</p><h2>Create a new task</h2></div><button type="button" onClick={() => setShowTaskModal(false)}><X size={20} /></button></div>
        <label>Task title<input value={taskForm.title} onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })} placeholder="e.g. Prepare project review" required /></label>
        <label>Description<textarea value={taskForm.description} onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })} placeholder="Describe the work..." required /></label>
        <div className="form-row"><label>Priority<select value={taskForm.priority} onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })}><option>Low</option><option>Medium</option><option>High</option></select></label><label>Due date<input type="date" value={taskForm.dueDate} onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })} required /></label></div>
        {user.role === "Admin" && <label>Assign to<select value={taskForm.assignedTo} onChange={(e) => setTaskForm({ ...taskForm, assignedTo: e.target.value })}><option value="">Unassigned</option>{users.map((member) => <option key={member._id} value={member._id}>{member.name}</option>)}</select></label>}
        <div className="modal-actions"><button type="button" className="secondary-button" onClick={() => setShowTaskModal(false)}>Cancel</button><button type="submit" className="primary-button">Create Task</button></div>
      </form></div>}
    </div>
  );
}

function AuthScreen({ mode, setMode, onSubmit, loading, error, notice }) {
  return (
    <div className="auth-page">
      <section className="auth-brand"><div className="auth-brand-top"><div className="brand-mark"><Sparkles size={22} /></div><span>PulseWorks AI</span></div><div className="auth-brand-copy"><div className="ai-pill"><Sparkles size={14} />AI-powered collaboration</div><h1>Bring your team together.<br />Build something amazing.</h1><p>Manage projects, organize tasks, collaborate with your team, and let AI help you work smarter.</p><div className="brand-features"><span><CheckCircle2 size={18} />Smart task management</span><span><CheckCircle2 size={18} />Real-time team collaboration</span><span><CheckCircle2 size={18} />AI-powered task summaries</span></div></div><p className="copyright">© 2026 PulseWorks AI. All rights reserved.</p></section>
      <section className="auth-form-side"><div className="auth-form-wrap"><div className="mobile-brand"><div className="brand-mark"><Sparkles size={21} /></div><span>PulseWorks AI</span></div><p className="auth-eyebrow">{mode === "login" ? "Welcome back" : "Create workspace"}</p><h2>{mode === "login" ? "Sign in to your workspace" : "Create your account"}</h2><p className="auth-subtitle">{mode === "login" ? "Enter your details to continue your journey." : "Join your team and start collaborating."}</p>{notice && <div className="notice">{notice}</div>}{error && <div className="auth-error">{error}</div>}
        <form onSubmit={onSubmit} className="auth-form">
          {mode === "register" && <label><span>Full Name</span><div className="input-wrap"><Users size={18} /><input name="name" placeholder="Jordan Lee" minLength={3} required /></div></label>}
          <label><span>Email Address</span><div className="input-wrap"><Mail size={18} /><input name="email" type="email" placeholder="you@example.com" required /></div></label>
          <label><span>Password</span><div className="input-wrap"><Lock size={18} /><input name="password" type="password" placeholder="Enter your password" minLength={mode === "register" ? 8 : 1} required /></div></label>
          <button className="auth-submit" disabled={loading}>{loading ? "Please wait..." : mode === "login" ? "Sign In" : "Create Account"}<ArrowRight size={18} /></button>
        </form>
        <div className="auth-divider"><span /><b>PULSEWORKS AI</b><span /></div><p className="auth-switch">{mode === "login" ? "Don't have an account?" : "Already have an account?"}<button onClick={() => setMode(mode === "login" ? "register" : "login")}>{mode === "login" ? "Create account" : "Sign in"}</button></p>
      </div></section>
    </div>
  );
}

function StatCard({ label, value, icon: Icon, tone }) {
  return <article className="stat-card"><div className={`stat-icon ${tone}`}><Icon size={21} /></div><div><p>{label}</p><strong>{value}</strong></div></article>;
}

function TaskTable({ tasks, onStatusChange }) {
  if (!tasks.length) return <div className="empty-table"><ClipboardList size={30} /><h3>No tasks found</h3><p>Create a task to get started.</p></div>;
  return <div className="task-table"><div className="task-table-head"><span>Task</span><span>Priority</span><span>Status</span><span>Due date</span></div>{tasks.map((task) => <div className="task-row" key={task._id}><div className="task-name"><div className="task-check"><ClipboardList size={17} /></div><div><strong>{task.title}</strong><span>{task.assignedTo?.name || "Unassigned"}</span></div></div><span className={`priority-pill ${task.priority?.toLowerCase()}`}>{task.priority}</span><select className={`status-select ${task.status?.replace(" ", "-").toLowerCase()}`} value={task.status} onChange={(e) => onStatusChange(task, e.target.value)}><option>Pending</option><option>In Progress</option><option>Completed</option></select><span className="due-date">{task.dueDate ? new Date(task.dueDate).toLocaleDateString() : "-"}</span></div>)}</div>;
}

export default App;
