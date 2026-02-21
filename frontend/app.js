const API = "http://localhost:8080";
const PASSWORD = "9999";

// ===== TABS =====

function showTab(name) {
    document.querySelectorAll(".tab-content").forEach(el => el.classList.remove("active"));
    document.querySelectorAll(".tab").forEach(el => el.classList.remove("active"));

    document.getElementById(name).classList.add("active");
    document.querySelector(`.tab[data-tab="${name}"]`).classList.add("active");

    window.location.hash = name;

    if (name === "patients") loadPatients();
    if (name === "appointments") loadAppointments();
    if (name === "records") loadRecords();
}

// ===== TOAST =====

function toast(message, type) {
    const el = document.getElementById("toast");
    el.textContent = message;
    el.className = "toast " + type + " show";
    setTimeout(() => el.classList.remove("show"), 3000);
}

// ===== PASSWORD CHECK =====

function checkPassword() {
    const input = prompt("Mot de passe requis :");
    return input === PASSWORD;
}

// ===== PATIENTS =====

async function loadPatients() {
    try {
        const res = await fetch(API + "/api/patients");
        const data = await res.json();
        const tbody = document.getElementById("patients-table");
        tbody.innerHTML = data.map(p =>
            `<tr>
                <td>${p.id}</td>
                <td>${p.nom}</td>
                <td>${p.prenom}</td>
                <td>${p.dateNaissance || "-"}</td>
                <td>${p.contact}</td>
                <td><button class="btn-action btn-edit" onclick='openEditPatient(${JSON.stringify(p)})'>Modifier</button></td>
            </tr>`
        ).join("");
    } catch (e) {
        toast("Erreur de connexion au serveur", "error");
    }
}

document.getElementById("patient-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
        const res = await fetch(API + "/api/patients", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                nom: document.getElementById("p-nom").value,
                prenom: document.getElementById("p-prenom").value,
                dateNaissance: document.getElementById("p-date").value,
                contact: document.getElementById("p-contact").value
            })
        });
        if (res.ok) {
            toast("Patient ajouté avec succès", "success");
            e.target.reset();
            loadPatients();
        } else {
            toast("Erreur lors de l'ajout", "error");
        }
    } catch (err) {
        toast("Erreur de connexion au serveur", "error");
    }
});

// ===== PATIENT EDIT MODAL =====

function openEditPatient(patient) {
    if (!checkPassword()) {
        toast("Mot de passe incorrect", "error");
        return;
    }
    document.getElementById("edit-id").value = patient.id;
    document.getElementById("edit-nom").value = patient.nom;
    document.getElementById("edit-prenom").value = patient.prenom;
    document.getElementById("edit-date").value = patient.dateNaissance || "";
    document.getElementById("edit-contact").value = patient.contact;
    document.getElementById("modal-overlay").classList.add("active");
}

function closeModal() {
    document.getElementById("modal-overlay").classList.remove("active");
}

async function savePatient() {
    const id = document.getElementById("edit-id").value;
    try {
        const res = await fetch(API + "/api/patients/" + id, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                nom: document.getElementById("edit-nom").value,
                prenom: document.getElementById("edit-prenom").value,
                dateNaissance: document.getElementById("edit-date").value,
                contact: document.getElementById("edit-contact").value
            })
        });
        if (res.ok) {
            toast("Patient modifié avec succès", "success");
            closeModal();
            loadPatients();
        } else {
            toast("Erreur lors de la modification", "error");
        }
    } catch (err) {
        toast("Erreur de connexion au serveur", "error");
    }
}

// Close modal on overlay click
document.getElementById("modal-overlay").addEventListener("click", (e) => {
    if (e.target === e.currentTarget) closeModal();
});

// ===== APPOINTMENTS =====

async function loadAppointments() {
    try {
        const patientId = document.getElementById("a-search-id").value;
        const url = patientId
            ? API + "/api/appointments/patient/" + patientId
            : API + "/api/appointments";
        const res = await fetch(url);
        const data = await res.json();
        const tbody = document.getElementById("appointments-table");
        tbody.innerHTML = data.map(a => {
            const isCancelled = a.statut === "ANNULE";
            return `<tr class="${isCancelled ? 'cancelled' : ''}">
                <td>${a.id}</td>
                <td>${a.patientId}</td>
                <td>${a.date ? a.date.replace("T", " ") : "-"}</td>
                <td>${a.motif}</td>
                <td>${a.statut || "PLANIFIE"}</td>
                <td>
                    ${!isCancelled ? `<button class="btn-action btn-cancel" onclick="cancelAppointment(${a.id})">Annuler</button>` : ''}
                    <button class="btn-action btn-delete" onclick="deleteAppointment(${a.id})">Supprimer</button>
                </td>
            </tr>`;
        }).join("");
        if (data.length === 0) tbody.innerHTML = '<tr><td colspan="6">Aucun rendez-vous trouvé</td></tr>';
    } catch (e) {
        toast("Erreur de connexion au serveur", "error");
    }
}

async function cancelAppointment(id) {
    if (!confirm("Annuler ce rendez-vous ?")) return;
    try {
        const res = await fetch(API + "/api/appointments/" + id + "/cancel", { method: "PUT" });
        if (res.ok) {
            toast("Rendez-vous annulé", "success");
            loadAppointments();
        } else {
            toast("Erreur lors de l'annulation", "error");
        }
    } catch (err) {
        toast("Erreur de connexion au serveur", "error");
    }
}

async function deleteAppointment(id) {
    if (!checkPassword()) {
        toast("Mot de passe incorrect", "error");
        return;
    }
    try {
        const res = await fetch(API + "/api/appointments/" + id, { method: "DELETE" });
        if (res.ok) {
            toast("Rendez-vous supprimé", "success");
            loadAppointments();
        } else {
            toast("Erreur lors de la suppression", "error");
        }
    } catch (err) {
        toast("Erreur de connexion au serveur", "error");
    }
}

document.getElementById("appointment-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const patientId = document.getElementById("a-patientId").value;
    try {
        const res = await fetch(API + "/api/appointments", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                patientId: parseInt(patientId),
                date: document.getElementById("a-date").value,
                motif: document.getElementById("a-motif").value
            })
        });
        if (res.ok) {
            toast("Rendez-vous créé avec succès", "success");
            e.target.reset();
            document.getElementById("a-search-id").value = "";
            loadAppointments();
        } else {
            toast("Erreur lors de la création", "error");
        }
    } catch (err) {
        toast("Erreur de connexion au serveur", "error");
    }
});

// ===== MEDICAL RECORDS =====

async function loadRecords() {
    try {
        const patientId = document.getElementById("r-search-id").value;
        let records;
        if (patientId) {
            const res = await fetch(API + "/api/medical-records/patient/" + patientId);
            const data = await res.json();
            records = data.records || [];
        } else {
            const res = await fetch(API + "/api/medical-records");
            records = await res.json();
        }
        const tbody = document.getElementById("records-table");
        tbody.innerHTML = records.map(r =>
            `<tr>
                <td>${r.id}</td>
                <td>${r.patientId}</td>
                <td>${r.diagnostic}</td>
                <td>${r.description}</td>
                <td>${r.date || "-"}</td>
            </tr>`
        ).join("");
        if (records.length === 0) tbody.innerHTML = '<tr><td colspan="5">Aucun dossier trouvé</td></tr>';
    } catch (e) {
        toast("Erreur de connexion au serveur", "error");
    }
}

document.getElementById("record-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const patientId = document.getElementById("r-patientId").value;
    try {
        const res = await fetch(API + "/api/medical-records", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                patientId: parseInt(patientId),
                diagnostic: document.getElementById("r-diagnostic").value,
                description: document.getElementById("r-description").value,
                date: document.getElementById("r-date").value
            })
        });
        if (res.ok) {
            toast("Dossier médical ajouté avec succès", "success");
            e.target.reset();
            document.getElementById("r-search-id").value = "";
            loadRecords();
        } else {
            toast("Erreur lors de l'ajout", "error");
        }
    } catch (err) {
        toast("Erreur de connexion au serveur", "error");
    }
});

// ===== INIT =====
const initialTab = window.location.hash.substring(1) || "patients";
showTab(initialTab);
