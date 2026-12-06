const apiUrl = (window.IMF_API_URL ?? "").replace(/\/$/, "");
    const loginPanel = document.querySelector("#loginPanel");
    const loginForm = document.querySelector("#loginForm");
    const dashboard = document.querySelector("#dashboard");
    const loginButton = document.querySelector("#loginButton");
    const feedback = document.querySelector("#feedback");
    const status = document.querySelector("#status");
    const rows = document.querySelector("#rows");
    const statuses = ["new", "contacted", "quoted", "closed"];
    let allEnquiries = [];

    async function request(path, options = {}) {
      const response = await fetch(`${apiUrl}${path}`, {
        ...options,
        credentials: "include",
        headers: {
          ...(options.body ? { "Content-Type": "application/json" } : {}),
          ...options.headers,
        },
      });
      if (response.status === 204) return null;
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        const error = new Error(body.error || `Request failed (${response.status}).`);
        error.status = response.status;
        throw error;
      }
      return body;
    }

    function showLogin(message = "") {
      loginPanel.hidden = false;
      dashboard.hidden = true;
      if (message) feedback.textContent = message;
    }

    function showDashboard() {
      loginPanel.hidden = true;
      dashboard.hidden = false;
      feedback.textContent = "";
    }

    function cell(value) {
      const element = document.createElement("td");
      element.textContent = value || "—";
      return element;
    }

    function labelInput(text, input) {
      const label = document.createElement("label");
      label.textContent = text;
      label.append(input);
      return label;
    }

    function datetimeValue(value) {
      if (!value) return "";
      const date = new Date(value);
      if (Number.isNaN(date.valueOf())) return "";
      return new Date(date.valueOf() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    }

    function renderEnquiry(enquiry) {
      const row = document.createElement("tr");
      row.append(
        cell(new Date(enquiry.created_at).toLocaleString()),
        cell(`${enquiry.name}\n${enquiry.company}`),
        cell(`${enquiry.email}\n${enquiry.phone}`),
        cell(`${enquiry.country}\nDestination: ${enquiry.destination}`),
        cell(`${enquiry.enquiry_type}\n${enquiry.product}\nQuantity: ${enquiry.quantity}`),
        cell(`${enquiry.packaging || "Packaging not specified"}\n${enquiry.requirements || ""}`),
        cell(enquiry.message),
      );

      const management = document.createElement("td");
      management.className = "notes";
      const statusSelect = document.createElement("select");
      statusSelect.setAttribute("aria-label", `Status for ${enquiry.name}`);
      statuses.forEach((value) => {
        const option = document.createElement("option");
        option.value = value;
        option.textContent = value;
        statusSelect.append(option);
      });
      statusSelect.value = statuses.includes(enquiry.status) ? enquiry.status : "new";

      const followUp = document.createElement("input");
      followUp.type = "datetime-local";
      followUp.value = datetimeValue(enquiry.follow_up_at);
      followUp.setAttribute("aria-label", `Follow-up date for ${enquiry.name}`);

      const notes = document.createElement("textarea");
      notes.maxLength = 5000;
      notes.value = enquiry.internal_notes || "";
      notes.setAttribute("aria-label", `Internal notes for ${enquiry.name}`);

      const save = document.createElement("button");
      save.type = "button";
      save.textContent = "Save update";
      save.addEventListener("click", async () => {
        save.disabled = true;
        save.textContent = "Saving…";
        try {
          await request(`/api/admin/enquiries/${encodeURIComponent(enquiry.id)}`, {
            method: "PATCH",
            body: JSON.stringify({
              status: statusSelect.value,
              internal_notes: notes.value,
              follow_up_at: followUp.value ? new Date(followUp.value).toISOString() : null,
            }),
          });
          setStatus("Enquiry updated.");
        } catch (error) {
          if (error.status === 401) showLogin("Your admin session has expired. Sign in again.");
          setStatus(error.message, true);
        } finally {
          save.disabled = false;
          save.textContent = "Save update";
        }
      });

      management.append(
        labelInput("Status", statusSelect),
        labelInput("Follow-up", followUp),
        labelInput("Internal notes", notes),
        save,
      );
      row.append(management);
      return row;
    }

    function setStatus(message, isError = false) {
      status.textContent = message;
      status.classList.toggle("error", isError);
    }

    function renderVisibleEnquiries() {
      const statusFilter = document.querySelector("#statusFilter").value;
      const search = document.querySelector("#searchFilter").value.trim().toLocaleLowerCase();
      const visible = allEnquiries.filter((enquiry) => {
        const matchesStatus = !statusFilter || enquiry.status === statusFilter;
        const matchesSearch = !search || [
          enquiry.name, enquiry.company, enquiry.email, enquiry.phone, enquiry.country,
          enquiry.destination, enquiry.product, enquiry.quantity, enquiry.message,
        ].some((value) => String(value || "").toLocaleLowerCase().includes(search));
        return matchesStatus && matchesSearch;
      });
      rows.replaceChildren(...visible.map(renderEnquiry));
      setStatus(`${visible.length} of ${allEnquiries.length} recent enquiries shown.`);
    }

    async function loadEnquiries() {
      setStatus("Loading seafood enquiries…");
      rows.replaceChildren();
      const suffix = "";
      try {
        const enquiries = await request(`/api/admin/enquiries${suffix}`);
        allEnquiries = enquiries;
        document.querySelector("#newCount").textContent = enquiries.filter((item) => item.status === "new").length;
        document.querySelector("#contactedCount").textContent = enquiries.filter((item) => item.status === "contacted").length;
        document.querySelector("#completedCount").textContent = enquiries.filter((item) => ["closed", "quoted"].includes(item.status)).length;
        renderVisibleEnquiries();
      } catch (error) {
        if (error.status === 401) showLogin("Your admin session has expired. Sign in again.");
        setStatus(error.message, true);
      }
    }

    loginForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      loginButton.disabled = true;
      loginButton.textContent = "Signing in…";
      feedback.textContent = "";
      try {
        await request("/api/admin/login", {
          method: "POST",
          body: JSON.stringify(Object.fromEntries(new FormData(loginForm).entries())),
        });
        loginForm.reset();
        showDashboard();
        await loadEnquiries();
      } catch (error) {
        feedback.textContent = error.message || "Sign in failed.";
      } finally {
        loginButton.disabled = false;
        loginButton.textContent = "Sign in";
      }
    });

    document.querySelector("#refreshButton").addEventListener("click", loadEnquiries);
    document.querySelector("#statusFilter").addEventListener("change", renderVisibleEnquiries);
    document.querySelector("#searchFilter").addEventListener("input", renderVisibleEnquiries);
    document.querySelector("#logoutButton").addEventListener("click", async () => {
      try {
        await request("/api/admin/logout", { method: "POST" });
        rows.replaceChildren();
        showLogin("You have been securely signed out.");
        setStatus("");
      } catch (error) {
        setStatus(error.message || "Logout failed.", true);
      }
    });

    request("/api/admin/session")
      .then(async () => {
        showDashboard();
        await loadEnquiries();
      })
      .catch((error) => {
        showLogin(error.status === 401 ? "" : error.message);
      });