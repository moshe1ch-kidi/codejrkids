import React, { useState, useEffect } from "react";
import { MessageSquarePlus, Send, X, CheckCircle, RefreshCw, Trash2, Mail, User, ShieldCheck, MessageSquare, Lock, KeyRound, LogOut, Settings, Copy, Check, BarChart3, AlertTriangle } from "lucide-react";
import { sendContactMessage, fetchContactMessages, deleteContactMessagesBatch, ContactMessage } from "../lib/firebase";
import { AnalyticsDashboard } from "./AnalyticsDashboard";
import { getAssetUrl } from "../utils/assets";

interface ContactModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ContactModal: React.FC<ContactModalProps> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<"form" | "admin">("form");
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [subject, setSubject] = useState("Feature Suggestion");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [success, setSuccess] = useState(false);
  const [isSavedLocally, setIsSavedLocally] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  // Hidden admin tab state & 5-click easter egg
  const [iconClicks, setIconClicks] = useState(0);
  const [showAdminTab, setShowAdminTab] = useState(false);

  // Admin password & lock state
  const [isAdminUnlocked, setIsAdminUnlocked] = useState(false);
  const [adminSubTab, setAdminSubTab] = useState<"messages" | "analytics">("messages");
  const [inputPassword, setInputPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [storedPassword, setStoredPassword] = useState(() => {
    return localStorage.getItem("codejr_admin_password") || "codejr$100";
  });
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [changePassSuccess, setChangePassSuccess] = useState("");

  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleIconClick = () => {
    const next = iconClicks + 1;
    if (next >= 5) {
      setShowAdminTab(true);
      setActiveTab("admin");
      setIconClicks(0);
    } else {
      setIconClicks(next);
    }
  };

  const [messagesList, setMessagesList] = useState<ContactMessage[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);
  const [bulkDeleteFeedback, setBulkDeleteFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [confirmSingleId, setConfirmSingleId] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && activeTab === "admin" && isAdminUnlocked) {
      loadMessages();
    }
  }, [isOpen, activeTab, isAdminUnlocked]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const loadMessages = async () => {
    setLoadingMessages(true);
    try {
      const data = await fetchContactMessages();
      setMessagesList(data);
      const validIds = new Set(data.map(m => m.id).filter((id): id is string => Boolean(id)));
      setSelectedIds(prev => new Set([...prev].filter(id => validIds.has(id))));
      setConfirmBulkDelete(false);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingMessages(false);
    }
  };

  const selectableIds = messagesList.map(m => m.id).filter((id): id is string => Boolean(id));
  const allSelected = selectableIds.length > 0 && selectableIds.every(id => selectedIds.has(id));

  const toggleSelectMessage = (id?: string) => {
    if (!id) return;
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
    setConfirmBulkDelete(false);
  };

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(selectableIds));
    }
    setConfirmBulkDelete(false);
  };

  const handleBulkDeleteConfirm = async () => {
    const idsToDelete = [...selectedIds];
    if (idsToDelete.length === 0) return;
    setIsBulkDeleting(true);
    setBulkDeleteFeedback(null);
    try {
      const result = await deleteContactMessagesBatch(idsToDelete);
      const deletedSet = new Set(result.deletedIds);
      if (deletedSet.size > 0) {
        setMessagesList(prev => prev.filter(m => !m.id || !deletedSet.has(m.id)));
        setSelectedIds(prev => new Set([...prev].filter(id => !deletedSet.has(id))));
      }
      setConfirmBulkDelete(false);

      if (result.failedCount > 0) {
        setBulkDeleteFeedback({
          type: "error",
          text: result.error || `Deleted ${deletedSet.size} message(s), failed to delete ${result.failedCount}.`
        });
      } else {
        setBulkDeleteFeedback({
          type: "success",
          text: `Deleted ${deletedSet.size} ${deletedSet.size === 1 ? "message" : "messages"} successfully.`
        });
        setTimeout(() => setBulkDeleteFeedback(null), 4000);
      }
      await loadMessages();
    } catch (err: any) {
      setBulkDeleteFeedback({
        type: "error",
        text: err?.message || "Failed to delete selected messages."
      });
    } finally {
      setIsBulkDeleting(false);
    }
  };

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputPassword === storedPassword) {
      setIsAdminUnlocked(true);
      setPasswordError("");
      setInputPassword("");
    } else {
      setPasswordError("Incorrect password. Please try again.");
    }
  };

  const handleChangePassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword.trim() || newPassword.length < 4) {
      setPasswordError("Password must be at least 4 characters long.");
      return;
    }
    localStorage.setItem("codejr_admin_password", newPassword);
    setStoredPassword(newPassword);
    setNewPassword("");
    setIsChangingPassword(false);
    setChangePassSuccess("Password updated successfully!");
    setTimeout(() => setChangePassSuccess(""), 3000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !contact.trim() || !message.trim()) {
      setErrorMessage("Please fill in all required fields.");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(contact.trim())) {
      setErrorMessage("Please enter a valid email address.");
      return;
    }

    const words = message.trim().split(/\s+/).filter(Boolean);
    if (words.length < 5) {
      setErrorMessage(`Please write a full message with at least 5 words (written ${words.length}/5).`);
      return;
    }

    setSending(true);
    setErrorMessage("");
    try {
      const res = await sendContactMessage({
        name: name.trim(),
        contact: contact.trim(),
        subject,
        message: message.trim()
      });
      setIsSavedLocally(Boolean(res?.isLocalFallback));
      setSuccess(true);
      setName("");
      setContact("");
      setMessage("");
    } catch (err: any) {
      console.warn("Contact form notice:", err);
      // Even in catch, fallback local storage saves message
      setIsSavedLocally(true);
      setSuccess(true);
    } finally {
      setSending(false);
    }
  };

  const handleDelete = async (id?: string) => {
    if (!id) return;
    if (confirmSingleId !== id) {
      setConfirmSingleId(id);
      return;
    }
    setConfirmSingleId(null);
    const result = await deleteContactMessagesBatch([id]);
    if (result.deletedIds.length > 0) {
      setMessagesList(prev => prev.filter(m => m.id !== id));
      setSelectedIds(prev => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
    if (result.failedCount > 0 && result.error) {
      setBulkDeleteFeedback({ type: "error", text: result.error });
    }
  };

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-2 sm:p-4 dir-ltr select-text overflow-hidden"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className={`bg-white rounded-2xl shadow-2xl w-full flex flex-col max-h-[92vh] sm:max-h-[88vh] overflow-hidden border border-gray-100 animate-in fade-in zoom-in duration-200 select-text transition-all ${activeTab === "admin" && isAdminUnlocked ? "max-w-4xl" : "max-w-lg"}`}>
        
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 px-5 py-3.5 text-white flex items-center justify-between shrink-0 shadow-xs z-20">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleIconClick}
              className="w-10 h-10 bg-white/20 hover:bg-white/30 rounded-xl flex items-center justify-center backdrop-blur-md p-1 overflow-hidden cursor-pointer select-none transition-transform active:scale-95 border-0 focus:outline-none"
              title="CodeJR Icon"
            >
              <img src={getAssetUrl('/UI/codejr_icon_1.png')} alt="CodeJR Icon" className="w-full h-full object-contain pointer-events-none" />
            </button>
            <div>
              <h2 className="text-lg sm:text-xl font-bold">Contact Us - CodeJR</h2>
              <p className="text-[11px] sm:text-xs text-blue-100">We'd love to hear your feedback, bug reports, or questions!</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-white/20 hover:bg-white/30 active:scale-95 transition-all flex items-center justify-center text-white cursor-pointer shadow-xs"
            title="Close (Esc)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs - Admin tab is hidden until icon is clicked 5 times */}
        <div className="flex border-b border-gray-200 bg-gray-50/90 px-4 pt-2 shrink-0 z-10">
          <button
            onClick={() => { setActiveTab("form"); setSuccess(false); }}
            className={`px-4 py-2.5 font-medium text-sm rounded-t-xl transition-all border-b-2 flex items-center gap-2 cursor-pointer ${
              activeTab === "form"
                ? "border-blue-600 text-blue-600 bg-white shadow-sm"
                : "border-transparent text-gray-500 hover:text-gray-800"
            }`}
          >
            <Send className="w-4 h-4" />
            <span>Contact Form</span>
          </button>
          
          {(showAdminTab || isAdminUnlocked || activeTab === "admin") && (
            <button
              onClick={() => setActiveTab("admin")}
              className={`px-4 py-2.5 font-medium text-sm rounded-t-xl transition-all border-b-2 flex items-center gap-2 cursor-pointer ${
                activeTab === "admin"
                  ? "border-blue-600 text-blue-600 bg-white shadow-sm"
                  : "border-transparent text-gray-500 hover:text-gray-800"
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Admin & Analytics</span>
            </button>
          )}
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto min-h-0 p-4 sm:p-6 select-text overscroll-contain">
          {activeTab === "form" && (
            <div>
              {success ? (
                <div className="py-8 text-center flex flex-col items-center justify-center">
                  <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-4 animate-bounce">
                    <CheckCircle className="w-10 h-10" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-800 mb-2">Message Sent Successfully!</h3>
                  <p className="text-gray-600 text-sm mb-6 max-w-xs leading-relaxed">
                    {isSavedLocally ? (
                      <>
                        תודה רבה! הודעתך נשמרה בהצלחה במערכת ותועבר למנהל.
                      </>
                    ) : (
                      "Thank you for reaching out. Your message has been saved and we will get back to you soon."
                    )}
                  </p>
                  <button
                    onClick={() => setSuccess(false)}
                    className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-xl text-sm transition-colors shadow-sm cursor-pointer"
                  >
                    Send Another Message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  {errorMessage && (
                    <div className="p-3 text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl">
                      {errorMessage}
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                      Full Name <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Enter your name..."
                        className="w-full pl-10 pr-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                      Email Address <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                      <input
                        type="email"
                        value={contact}
                        onChange={(e) => setContact(e.target.value)}
                        placeholder="example@mail.com"
                        className="w-full pl-10 pr-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                      Subject
                    </label>
                    <select
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all bg-white"
                    >
                      <option value="Feature Suggestion">Feature Suggestion</option>
                      <option value="Bug Report">Bug Report</option>
                      <option value="General Question">General Question</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                      Message <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <textarea
                        rows={4}
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Type your message here (at least 5 words)..."
                        className="w-full p-3 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all resize-none"
                        required
                      ></textarea>
                      <div className="flex justify-between items-center mt-1 text-[11px]">
                        <span className="text-gray-500">
                          Minimum 5 words required
                        </span>
                        <span className={`font-semibold ${message.trim().split(/\s+/).filter(Boolean).length >= 5 ? "text-green-600" : "text-amber-600"}`}>
                          {message.trim().split(/\s+/).filter(Boolean).length} / 5 words
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={sending}
                      className="w-full py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold text-sm rounded-xl transition-all shadow-md hover:shadow-lg disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {sending ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          <span>Sending...</span>
                        </>
                      ) : (
                        <>
                          <Send className="w-4 h-4" />
                          <span>Send Message</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {activeTab === "admin" && (
            <div>
              {!isAdminUnlocked ? (
                /* Password Protection Screen */
                <div className="py-6 px-2 text-center flex flex-col items-center">
                  <div className="w-14 h-14 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mb-3 border border-indigo-100 shadow-sm">
                    <Lock className="w-7 h-7" />
                  </div>
                  <h3 className="text-lg font-bold text-gray-800 mb-1">Admin Password Required</h3>
                  <p className="text-xs text-gray-500 mb-6 max-w-xs">
                    This area contains private feedback messages. Enter password to view.
                  </p>

                  <form onSubmit={handlePasswordSubmit} className="w-full max-w-xs space-y-3">
                    {passwordError && (
                      <div className="p-2.5 text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg">
                        {passwordError}
                      </div>
                    )}
                    <div className="relative">
                      <KeyRound className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                      <input
                        type="password"
                        value={inputPassword}
                        onChange={(e) => setInputPassword(e.target.value)}
                        placeholder="Enter admin password..."
                        className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                        autoFocus
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm rounded-xl transition-all shadow-sm cursor-pointer flex items-center justify-center gap-2"
                    >
                      <span>Unlock Messages</span>
                    </button>
                  </form>
                </div>
              ) : (
                /* Unlocked Admin View with Sub-tabs (Messages / Analytics) */
                <div className="space-y-4">
                  {/* Admin Sub-Tabs Header */}
                  <div className="flex items-center justify-between gap-2 p-1.5 bg-gray-100/90 rounded-xl border border-gray-200">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setAdminSubTab("messages");
                          setIsChangingPassword(false);
                        }}
                        className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
                          adminSubTab === "messages" && !isChangingPassword
                            ? "bg-white text-blue-600 shadow-xs"
                            : "text-gray-600 hover:text-gray-900"
                        }`}
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>Messages ({messagesList.length})</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setAdminSubTab("analytics");
                          setIsChangingPassword(false);
                        }}
                        className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
                          adminSubTab === "analytics" && !isChangingPassword
                            ? "bg-white text-indigo-600 shadow-xs"
                            : "text-gray-600 hover:text-gray-900"
                        }`}
                      >
                        <BarChart3 className="w-3.5 h-3.5" />
                        <span>Analytics & Stats</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setIsChangingPassword(!isChangingPassword)}
                        className={`px-2.5 py-1 text-[11px] font-medium rounded-lg flex items-center gap-1 transition-colors cursor-pointer ${
                          isChangingPassword
                            ? "bg-indigo-600 text-white shadow-xs"
                            : "bg-white hover:bg-gray-200 text-gray-700 border border-gray-200"
                        }`}
                        title="Change Admin Password"
                      >
                        <Settings className="w-3 h-3" />
                        <span>Password</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setIsAdminUnlocked(false);
                          setIsChangingPassword(false);
                        }}
                        className="px-2.5 py-1 text-[11px] bg-red-50 hover:bg-red-100 text-red-600 font-medium rounded-lg flex items-center gap-1 transition-colors cursor-pointer border border-red-200/60"
                        title="Lock Admin Area"
                      >
                        <LogOut className="w-3 h-3" />
                        <span>Lock</span>
                      </button>
                    </div>
                  </div>

                  {changePassSuccess && (
                    <div className="p-2 text-xs text-green-700 bg-green-50 border border-green-200 rounded-lg">
                      {changePassSuccess}
                    </div>
                  )}

                  {isChangingPassword ? (
                    <form onSubmit={handleChangePassword} className="p-4 bg-gray-50 rounded-xl border border-gray-200 space-y-3">
                      <h4 className="text-xs font-bold text-gray-700 flex items-center gap-1.5">
                        <Settings className="w-4 h-4 text-indigo-600" />
                        <span>Change Admin Password</span>
                      </h4>
                      <input
                        type="password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Enter new password (min 4 chars)..."
                        className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg bg-white"
                        required
                      />
                      <div className="flex gap-2 justify-end">
                        <button
                          type="button"
                          onClick={() => setIsChangingPassword(false)}
                          className="px-3 py-1.5 text-xs text-gray-600 hover:bg-gray-200 rounded-lg cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="px-3 py-1.5 text-xs bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg cursor-pointer"
                        >
                          Save New Password
                        </button>
                      </div>
                    </form>
                  ) : adminSubTab === "analytics" ? (
                    /* Internal Analytics Dashboard */
                    <AnalyticsDashboard onClose={onClose} />
                  ) : (
                    /* Messages View */
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2 pb-1 flex-wrap">
                        <div className="flex items-center gap-3 flex-wrap">
                          <span className="text-xs text-gray-500 font-medium">
                            Total feedback & inquiries: <strong className="text-gray-800">{messagesList.length}</strong>
                          </span>

                          {selectableIds.length > 0 && (
                            <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 px-2.5 py-1 rounded-lg cursor-pointer select-none transition-colors">
                              <input
                                type="checkbox"
                                checked={allSelected}
                                onChange={toggleSelectAll}
                                className="w-3.5 h-3.5 rounded accent-blue-600 cursor-pointer"
                              />
                              <span>{allSelected ? "Deselect All" : "Select All"}</span>
                            </label>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 flex-wrap">
                          {selectedIds.size > 0 && (
                            <button
                              type="button"
                              onClick={() => setConfirmBulkDelete(true)}
                              disabled={isBulkDeleting}
                              className="px-2.5 py-1 text-[11px] bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-50 shadow-xs"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Delete Selected ({selectedIds.size})</span>
                            </button>
                          )}

                          <button
                            onClick={loadMessages}
                            disabled={loadingMessages}
                            className="px-2.5 py-1 text-[11px] bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium rounded-lg flex items-center gap-1 transition-colors cursor-pointer"
                          >
                            <RefreshCw className={`w-3 h-3 ${loadingMessages ? "animate-spin text-blue-600" : ""}`} />
                            <span>Refresh Messages</span>
                          </button>
                        </div>
                      </div>

                      {bulkDeleteFeedback && (
                        <div
                          className={`p-2.5 rounded-xl border text-xs font-medium flex items-center justify-between gap-2 ${
                            bulkDeleteFeedback.type === "error"
                              ? "bg-red-50 border-red-200 text-red-800"
                              : "bg-green-50 border-green-200 text-green-800"
                          }`}
                        >
                          <span>{bulkDeleteFeedback.text}</span>
                          <button
                            type="button"
                            onClick={() => setBulkDeleteFeedback(null)}
                            className="p-0.5 hover:opacity-70 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}

                      {confirmBulkDelete && selectedIds.size > 0 && (
                        <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-center justify-between gap-3 flex-wrap animate-in fade-in">
                          <div className="flex items-center gap-2 text-xs text-red-900">
                            <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                            <span>
                              Delete <strong>{selectedIds.size}</strong> selected {selectedIds.size === 1 ? "message" : "messages"} permanently?
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setConfirmBulkDelete(false)}
                              disabled={isBulkDeleting}
                              className="px-2.5 py-1 text-xs bg-white hover:bg-gray-100 text-gray-700 border border-gray-200 rounded-lg cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={handleBulkDeleteConfirm}
                              disabled={isBulkDeleting}
                              className="px-3 py-1 text-xs bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg cursor-pointer flex items-center gap-1 shadow-xs"
                            >
                              {isBulkDeleting && <RefreshCw className="w-3 h-3 animate-spin" />}
                              <span>Confirm Delete</span>
                            </button>
                          </div>
                        </div>
                      )}

                      {loadingMessages ? (
                        <div className="py-12 text-center text-gray-500 text-sm flex flex-col items-center gap-2">
                          <RefreshCw className="w-6 h-6 animate-spin text-blue-600" />
                          <span>Loading messages from Firebase...</span>
                        </div>
                      ) : messagesList.length === 0 ? (
                        <div className="py-12 text-center text-gray-400 text-sm">
                          <MessageSquare className="w-10 h-10 mx-auto mb-2 opacity-30" />
                          <span>No messages submitted yet</span>
                        </div>
                      ) : (
                        <div className="max-h-80 overflow-y-auto space-y-3 pl-1 select-text">
                          {messagesList.map((msg) => {
                            const contactKey = `contact-${msg.id}`;
                            const messageKey = `msg-${msg.id}`;
                            const isContactCopied = copiedKey === contactKey;
                            const isMessageCopied = copiedKey === messageKey;
                            const isSelected = Boolean(msg.id && selectedIds.has(msg.id));

                            return (
                              <div
                                key={msg.id}
                                className={`p-3.5 rounded-xl border transition-all text-left relative group select-text ${
                                  isSelected
                                    ? "bg-blue-50/50 border-blue-400 shadow-xs"
                                    : "bg-gray-50 border-gray-200 hover:border-gray-300"
                                }`}
                              >
                                <div className="flex items-start justify-between gap-2 mb-1">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    {msg.id && (
                                      <input
                                        type="checkbox"
                                        checked={isSelected}
                                        onChange={() => toggleSelectMessage(msg.id)}
                                        aria-label={`Select message from ${msg.name}`}
                                        className="w-4 h-4 rounded accent-blue-600 cursor-pointer shrink-0"
                                      />
                                    )}
                                    <span className="font-bold text-gray-900 text-sm select-text">{msg.name}</span>
                                    <span className="text-xs text-indigo-600 font-medium bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-100 select-text flex items-center gap-1">
                                      <span>{msg.contact}</span>
                                      <button
                                        onClick={() => handleCopy(msg.contact, contactKey)}
                                        className="p-0.5 hover:bg-indigo-100 rounded text-indigo-500 transition-colors cursor-pointer"
                                        title="Copy email/contact"
                                      >
                                        {isContactCopied ? <Check className="w-3 h-3 text-green-600" /> : <Copy className="w-3 h-3" />}
                                      </button>
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-1.5 shrink-0">
                                    {msg.isLocalFallback && (
                                      <span className="px-2 py-0.5 bg-amber-100 text-amber-800 text-[10px] font-bold rounded-full">
                                        Local Backup
                                      </span>
                                    )}
                                    <span className="px-2 py-0.5 bg-blue-100 text-blue-800 text-[10px] font-bold rounded-full">
                                      {msg.subject}
                                    </span>
                                  </div>
                                </div>
                                
                                <div className="mt-2 bg-white p-2.5 rounded-lg border border-gray-100 relative group/msg">
                                  <p className="text-xs text-gray-700 whitespace-pre-wrap select-text pr-6">
                                    {msg.message}
                                  </p>
                                  <button
                                    onClick={() => handleCopy(msg.message, messageKey)}
                                    className="absolute top-2 right-2 p-1 bg-gray-50 hover:bg-gray-100 border border-gray-200 rounded text-gray-500 hover:text-gray-700 transition-colors cursor-pointer"
                                    title="Copy message text"
                                  >
                                    {isMessageCopied ? <Check className="w-3 h-3 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
                                  </button>
                                </div>

                                <div className="mt-2 flex items-center justify-between text-[10px] text-gray-400">
                                  <span className="select-text">
                                    {msg.createdAt?.seconds
                                      ? new Date(msg.createdAt.seconds * 1000).toLocaleString("en-US")
                                      : "Just now"}
                                  </span>
                                  {confirmSingleId === msg.id ? (
                                    <div className="flex items-center gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() => setConfirmSingleId(null)}
                                        className="px-1.5 py-0.5 rounded bg-gray-200 hover:bg-gray-300 text-gray-700 font-medium cursor-pointer"
                                      >
                                        Cancel
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleDelete(msg.id)}
                                        className="px-2 py-0.5 rounded bg-red-600 hover:bg-red-700 text-white font-bold cursor-pointer"
                                      >
                                        Delete
                                      </button>
                                    </div>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => handleDelete(msg.id)}
                                      className="text-red-500 hover:text-red-700 p-1 rounded transition-colors cursor-pointer"
                                      title="Delete message"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

      </div>
    </div>
  );
};
