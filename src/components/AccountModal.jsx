import React, { useEffect, useState } from "react";
import Modal from "./Modal.jsx";

const emptyForm = {
  name: "",
  email: "",
  identity: "",
  phone: "",
  password: "",
};

export default function AccountModal({
  open,
  onClose,
  currentUser,
  users,
  onLogin,
  onRegister,
  onSignOut,
  onChangePassword,
  onSaveProfile,
  onPromote,
  supabaseEnabled,
  orders = [],
}) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState(emptyForm);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setNewPassword("");
    setConfirmPassword("");
    setPasswordError("");
    setForm(
      currentUser
        ? {
            ...emptyForm,
            name: currentUser.name,
            email: currentUser.email || "",
            phone: currentUser.phone,
            identity: currentUser.address || "",
          }
        : emptyForm
    );
    setMode("login");
  }, [open, currentUser]);

  if (!open) return null;

  const update = (key) => (event) =>
    setForm((previous) => ({ ...previous, [key]: event.target.value }));
  const submit = async (event) => {
    event.preventDefault();
    if (authSubmitting) return;
    setAuthSubmitting(true);
    try {
      if (mode === "register") await onRegister(form);
      else await onLogin(form);
    } finally {
      setAuthSubmitting(false);
    }
  };
  const submitPassword = async (event) => {
    event.preventDefault();
    setPasswordError("");
    if (newPassword !== confirmPassword) {
      setPasswordError("Yangi parollar mos kelmadi.");
      return;
    }

    setPasswordSaving(true);
    try {
      const changed = await onChangePassword(newPassword);
      if (changed) {
        setNewPassword("");
        setConfirmPassword("");
      }
    } finally {
      setPasswordSaving(false);
    }
  };
  const submitProfile = async (event) => {
    event.preventDefault();
    setProfileSaving(true);
    try {
      await onSaveProfile({
        name: form.name.trim(),
        phone: form.phone.trim(),
        address: form.identity.trim(),
      });
    } finally {
      setProfileSaving(false);
    }
  };

  return (
    <Modal id="accM" open={open} title="👤 Shaxsiy kabinet" onClose={onClose}>
      <p id="accHi" style={{ color: "var(--muted)", fontSize: 13 }}>
        {currentUser
          ? `Xush kelibsiz, ${currentUser.name}!${
              currentUser.role === "admin" ? " Siz adminsiz." : ""
            }`
          : "Hisobingizga kiring yoki yangi hisob yarating."}
      </p>

      {currentUser ? (
        <div className="f">
          <div className="adm-it">
            <div className="th">👤</div>
            <div className="nm">
              {currentUser.name}
              <small>{currentUser.email}</small>
              <small>{currentUser.phone}</small>
              {currentUser.address && <small>{currentUser.address}</small>}
            </div>
            <form className="f account-profile-form" onSubmit={submitProfile}>
              <h3>Profil sozlamalari</h3>
              <label htmlFor="profile-name">Ism familiya</label>
              <input
                id="profile-name"
                autoComplete="name"
                required
                value={form.name}
                onChange={update("name")}
              />
              <div className="row2">
                <div>
                  <label htmlFor="profile-phone">Telefon raqami</label>
                  <input
                    id="profile-phone"
                    autoComplete="tel"
                    type="tel"
                    required
                    value={form.phone}
                    onChange={update("phone")}
                  />
                </div>
                <div>
                  <label htmlFor="profile-address">Yetkazish manzili</label>
                  <input
                    id="profile-address"
                    autoComplete="street-address"
                    value={form.identity}
                    onChange={update("identity")}
                    placeholder="Shahar, ko‘cha, uy"
                  />
                </div>
              </div>
              <button className="btn" type="submit" disabled={profileSaving}>
                {profileSaving ? "Saqlanmoqda..." : "Profilni saqlash"}
              </button>
            </form>
            <div className="account-notifications">
              <h3>Bildirishnomalar</h3>
              {orders
                .filter((order) =>
                  String(order.phone || "").replace(/\D/g, "") ===
                  String(currentUser.phone || "").replace(/\D/g, "")
                )
                .slice(0, 4)
                .map((order) => (
                  <div className="account-notification" key={order.id}>
                    <span>🔔</span>
                    <div>
                      <b>{order.no || `Buyurtma ${order.id}`}</b>
                      <small>{order.status}</small>
                    </div>
                  </div>
                ))}
              {!orders.some(
                (order) =>
                  String(order.phone || "").replace(/\D/g, "") ===
                  String(currentUser.phone || "").replace(/\D/g, "")
              ) && (
                <p style={{ color: "var(--muted)", fontSize: 12 }}>
                  Yangi bildirishnoma yo‘q.
                </p>
              )}
            </div>
          </div>
          {currentUser.role === "admin" && (
            <div id="adminTools">
              <hr />
              <h3 style={{ margin: "14px 0 8px" }}>⚙️ Admin hisoblari</h3>
              <p style={{ color: "var(--muted)", fontSize: 12, marginBottom: 8 }}>
                {supabaseEnabled
                  ? "Admin huquqlari umumiy bazada himoyalanadi."
                  : "Demo rejimida admin huquqi faqat shu brauzerda saqlanadi."}
              </p>
              <div id="adminList">
                {users.map((user) => (
                  <div className="adm-it" key={user.id}>
                    <div className="nm">
                      {user.name}
                      <small>
                        {user.email} · {user.role === "admin" ? "Admin" : "Mijoz"}
                      </small>
                    </div>
                    {user.role === "admin" ? (
                      <b>ADMIN</b>
                    ) : (
                      <button
                        className="btn ghost sm"
                        type="button"
                        onClick={() => onPromote(user.id)}
                      >
                        Admin qilish
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
          {supabaseEnabled && (
            <form className="f" onSubmit={submitPassword}>
              <h3>Parolni almashtirish</h3>
              <label htmlFor="new-password">Yangi parol (kamida 6 belgi)</label>
              <input
                id="new-password"
                type="password"
                autoComplete="new-password"
                minLength={6}
                required
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
              />
              <label htmlFor="confirm-new-password">Yangi parolni takrorlang</label>
              <input
                id="confirm-new-password"
                type="password"
                autoComplete="new-password"
                minLength={6}
                required
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
              />
              {passwordError && (
                <p role="alert" style={{ color: "#e67e6e", fontSize: 12 }}>
                  {passwordError}
                </p>
              )}
              <button className="btn" type="submit" disabled={passwordSaving}>
                {passwordSaving ? "Saqlanmoqda..." : "Parolni saqlash"}
              </button>
            </form>
          )}
          <button
            id="aOut"
            className="btn ghost"
            type="button"
            onClick={onSignOut}
          >
            Chiqish
          </button>
        </div>
      ) : (
        <form className="f" onSubmit={submit}>
          {mode === "register" && (
            <>
              <input
                autoComplete="name"
                placeholder="Ism familiya"
                required
                value={form.name}
                onChange={update("name")}
              />
              <input
                autoComplete="tel"
                type="tel"
                placeholder="Telefon raqami"
                required
                value={form.phone}
                onChange={update("phone")}
              />
            </>
          )}
          {(supabaseEnabled || mode === "register" || mode === "login") && (
            <input
              autoComplete="email"
              type="email"
              placeholder="Email manzilingiz"
              required
              value={form.email}
              onChange={update("email")}
            />
          )}
          <input
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            type="password"
            placeholder="Parol (kamida 6 belgi)"
            minLength={6}
            required
            value={form.password}
            onChange={update("password")}
          />
          <button id="aSave" className="btn" type="submit" disabled={authSubmitting}>
            {authSubmitting
              ? "Iltimos kuting..."
              : mode === "login"
                ? "Kirish"
                : "Ro‘yxatdan o‘tish"}
          </button>
          <button
            id="aMode"
            className="btn ghost"
            type="button"
            onClick={() =>
              setMode((previous) =>
                previous === "login" ? "register" : "login"
              )
            }
          >
            {mode === "login" ? "Yangi hisob yaratish" : "Hisobim bor — kirish"}
          </button>
        </form>
      )}
    </Modal>
  );
}
