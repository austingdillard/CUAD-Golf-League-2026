(function () {
  const STORAGE_KEY = "clemson-athletics-golf-league-2026";
  const DEFAULT_ADMINS = ["agdilla@clemson.edu", "wcotton@clemson.edu", "rrkeys@clemson.edu"];
  let seedEmailById = new Map();
  const seed = normalizeState(window.LEAGUE_SEED || fallbackSeed());
  seedEmailById = new Map(seed.players.filter((player) => player.email).map((player) => [player.id, player.email]));
  let state = loadState();
  let activeView = "dashboard";

  const els = {};
  const adminViews = new Set(["players", "audit", "data"]);

  document.addEventListener("DOMContentLoaded", init);

  function init() {
    cacheElements();
    bindNavigation();
    bindAuth();
    bindScoreEntry();
    bindPlayerSubmission();
    bindLeaderboards();
    bindAudit();
    bindRoster();
    bindTeeTimes();
    bindDataActions();
    populateRoundSelect();
    populateLeaderboardRoundSelect();
    populatePlayerRoundSelect();
    populateCourseSelect();
    populateTeamOptions();
    renderAll();
  }

  function cacheElements() {
    Object.assign(els, {
      navButtons: Array.from(document.querySelectorAll(".nav-button")),
      viewButtons: Array.from(document.querySelectorAll("[data-view-jump]")),
      views: Array.from(document.querySelectorAll(".view")),
      adminOnly: Array.from(document.querySelectorAll(".admin-only")),
      authCard: document.getElementById("authCard"),
      signInForm: document.getElementById("signInForm"),
      loginEmail: document.getElementById("loginEmail"),
      authUser: document.getElementById("authUser"),
      signedInEmail: document.getElementById("signedInEmail"),
      signedInRole: document.getElementById("signedInRole"),
      signOutButton: document.getElementById("signOutButton"),
      kpiGrid: document.getElementById("kpiGrid"),
      leaderboardChart: document.getElementById("leaderboardChart"),
      roundChart: document.getElementById("roundChart"),
      insightList: document.getElementById("insightList"),
      upcomingTeeTimes: document.getElementById("upcomingTeeTimes"),
      leaderboardRoundSelect: document.getElementById("leaderboardRoundSelect"),
      leaderboardMetricSelect: document.getElementById("leaderboardMetricSelect"),
      weeklyLeaderboardKicker: document.getElementById("weeklyLeaderboardKicker"),
      weeklyLeaderboardTitle: document.getElementById("weeklyLeaderboardTitle"),
      seasonLeaderboardTitle: document.getElementById("seasonLeaderboardTitle"),
      weeklyLeaderboardTable: document.getElementById("weeklyLeaderboardTable"),
      seasonLeaderboardTable: document.getElementById("seasonLeaderboardTable"),
      weeklyNetMini: document.getElementById("weeklyNetMini"),
      weeklyGrossMini: document.getElementById("weeklyGrossMini"),
      seasonNetMini: document.getElementById("seasonNetMini"),
      seasonGrossMini: document.getElementById("seasonGrossMini"),
      playerRoundSelect: document.getElementById("playerRoundSelect"),
      playerCourseSelect: document.getElementById("playerCourseSelect"),
      playerLockPanel: document.getElementById("playerLockPanel"),
      playerScoreForm: document.getElementById("playerScoreForm"),
      playerSubmitName: document.getElementById("playerSubmitName"),
      playerGrossTotal: document.getElementById("playerGrossTotal"),
      playerNextHandicap: document.getElementById("playerNextHandicap"),
      playerScorecardGrid: document.getElementById("playerScorecardGrid"),
      playerSubmissionNote: document.getElementById("playerSubmissionNote"),
      roundSelect: document.getElementById("roundSelect"),
      scoreSearch: document.getElementById("scoreSearch"),
      scoreSummary: document.getElementById("scoreSummary"),
      scoreTableBody: document.getElementById("scoreTableBody"),
      standingsSearch: document.getElementById("standingsSearch"),
      standingsBody: document.getElementById("standingsBody"),
      playerSearch: document.getElementById("playerSearch"),
      playerBody: document.getElementById("playerBody"),
      addPlayerForm: document.getElementById("addPlayerForm"),
      newPlayerName: document.getElementById("newPlayerName"),
      newPlayerHandicap: document.getElementById("newPlayerHandicap"),
      auditStatusFilter: document.getElementById("auditStatusFilter"),
      adminLockPanel: document.getElementById("adminLockPanel"),
      auditBody: document.getElementById("auditBody"),
      auditLog: document.getElementById("auditLog"),
      teeEventSelect: document.getElementById("teeEventSelect"),
      teeEventMeta: document.getElementById("teeEventMeta"),
      teeSlots: document.getElementById("teeSlots"),
      addEventForm: document.getElementById("addEventForm"),
      newEventTitle: document.getElementById("newEventTitle"),
      newEventDate: document.getElementById("newEventDate"),
      newEventCourse: document.getElementById("newEventCourse"),
      newSlotTime: document.getElementById("newSlotTime"),
      addSlotButton: document.getElementById("addSlotButton"),
      removeEventButton: document.getElementById("removeEventButton"),
      clearRoundButton: document.getElementById("clearRoundButton"),
      teamOptions: document.getElementById("teamOptions"),
      exportQuick: document.getElementById("exportQuick"),
      exportData: document.getElementById("exportData"),
      exportExcel: document.getElementById("exportExcel"),
      importData: document.getElementById("importData"),
      importInput: document.getElementById("importInput"),
      resetData: document.getElementById("resetData"),
      adminEmailsInput: document.getElementById("adminEmailsInput"),
      inviteEmailsInput: document.getElementById("inviteEmailsInput"),
      saveAccessButton: document.getElementById("saveAccessButton"),
      sourceWorkbook: document.getElementById("sourceWorkbook"),
      dataSummary: document.getElementById("dataSummary"),
      toast: document.getElementById("toast"),
    });
  }

  function bindNavigation() {
    els.navButtons.forEach((button) => {
      button.addEventListener("click", () => setView(button.dataset.view));
    });
    els.viewButtons.forEach((button) => {
      button.addEventListener("click", () => setView(button.dataset.viewJump));
    });
  }

  function bindAuth() {
    els.signInForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const email = normalizeEmail(els.loginEmail.value);
      if (!isAllowedEmail(email)) {
        showToast("Use a Clemson email or invited address");
        return;
      }
      state.currentUser = {
        email,
        role: isAdminEmail(email) ? "admin" : "player",
        signedInAt: new Date().toISOString(),
      };
      els.loginEmail.value = "";
      saveState();
      renderAll();
      showToast("Signed in");
    });
    els.signOutButton.addEventListener("click", () => {
      state.currentUser = null;
      saveState();
      renderAll();
      setView("dashboard");
      showToast("Signed out");
    });
  }

  function bindPlayerSubmission() {
    els.playerRoundSelect.addEventListener("change", () => {
      state.selectedPlayerRoundId = els.playerRoundSelect.value;
      saveState();
      renderPlayerSubmission();
    });
    els.playerCourseSelect.addEventListener("change", () => {
      state.selectedCourseId = els.playerCourseSelect.value;
      saveState();
      renderPlayerSubmission();
    });
    els.playerScorecardGrid.addEventListener("input", updatePlayerScorePreview);
    els.playerScoreForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const player = currentMappedPlayer();
      const round = getRound(currentPlayerRoundId());
      const course = currentCourse();
      if (!player || !round || !course) {
        showToast("Sign in with a mapped player email");
        return;
      }
      const holes = readHoleScores();
      if (!holes.every((score) => Number.isFinite(score) && score > 0)) {
        showToast("Enter every hole score");
        return;
      }
      const gross = holes.reduce((sum, score) => sum + score, 0);
      const handicap = handicapForRound(player.id, round.id);
      const submission = {
        id: makeId("sub"),
        roundId: round.id,
        playerId: player.id,
        email: state.currentUser.email,
        courseId: course.id,
        holeScores: holes,
        gross,
        handicap,
        net: gross - handicap,
        status: "pending",
        submittedAt: new Date().toISOString(),
        submittedBy: state.currentUser.email,
        reviewedAt: "",
        reviewedBy: "",
        adminGross: gross,
        adminHandicap: handicap,
        adminNote: cleanName(els.playerSubmissionNote.value),
      };
      const existingPending = state.scoreSubmissions.find(
        (item) => item.roundId === round.id && item.playerId === player.id && item.status === "pending"
      );
      if (existingPending) {
        Object.assign(existingPending, submission, { id: existingPending.id, submittedAt: new Date().toISOString() });
        addAudit("resubmitted", existingPending, "Player updated pending score");
      } else {
        state.scoreSubmissions.push(submission);
        addAudit("submitted", submission, "Player submitted score");
      }
      els.playerSubmissionNote.value = "";
      saveState();
      renderAll();
      showToast("Score submitted for review");
    });
  }

  function bindLeaderboards() {
    els.leaderboardRoundSelect.addEventListener("change", () => {
      state.selectedLeaderboardRoundId = els.leaderboardRoundSelect.value;
      saveState();
      renderLeaderboards();
    });
    els.leaderboardMetricSelect.addEventListener("change", () => {
      state.selectedLeaderboardMetric = els.leaderboardMetricSelect.value;
      saveState();
      renderLeaderboards();
    });
  }

  function bindScoreEntry() {
    els.roundSelect.addEventListener("change", () => {
      state.selectedRoundId = els.roundSelect.value;
      saveState();
      renderScores();
      renderDashboard();
      renderStandings();
      renderLeaderboards();
    });
    els.scoreSearch.addEventListener("input", renderScores);
    els.scoreTableBody.addEventListener("input", (event) => handleScoreBookInput(event, false));
    els.scoreTableBody.addEventListener("change", (event) => handleScoreBookInput(event, true));
    function handleScoreBookInput(event, refreshScorebook) {
      if (!isAdmin()) return;
      const row = event.target.closest("tr[data-player-id]");
      if (!row) return;
      if (!event.target.matches("[data-score-field]")) return;
      const playerId = row.dataset.playerId;
      const roundId = currentRoundId();
      const patch = {};
      if (event.target.matches("[data-score-field='gross']")) patch.gross = parseOptionalNumber(event.target.value);
      if (event.target.matches("[data-score-field='handicap']")) patch.handicap = parseOptionalNumber(event.target.value);
      if (event.target.matches("[data-score-field='team']")) patch.team = event.target.value.trim();
      upsertScore(roundId, playerId, patch, refreshScorebook ? "Admin scorebook edit" : "");
      saveState();
      renderDashboard();
      renderStandings();
      renderLeaderboards();
      renderPlayers();
      if (refreshScorebook) renderScores();
    }
    els.clearRoundButton.addEventListener("click", () => {
      if (!isAdmin()) return;
      const round = getRound(currentRoundId());
      if (!round || !window.confirm(`Clear scores for ${round.label}?`)) return;
      state.scores = state.scores.filter((score) => score.roundId !== round.id);
      addAudit("round_cleared", { roundId: round.id }, `Admin cleared ${round.label}`);
      saveState();
      renderAll();
      showToast("Round cleared");
    });
  }

  function bindAudit() {
    els.auditStatusFilter.addEventListener("change", renderAudit);
    els.auditBody.addEventListener("click", (event) => {
      const button = event.target.closest("[data-audit-action]");
      if (!button || !isAdmin()) return;
      const submission = state.scoreSubmissions.find((item) => item.id === button.dataset.submissionId);
      if (!submission) return;
      const row = event.target.closest("tr");
      const gross = parseOptionalNumber(row.querySelector("[data-admin-gross]").value);
      const handicap = parseOptionalNumber(row.querySelector("[data-admin-handicap]").value);
      const note = cleanName(row.querySelector("[data-admin-note]").value);
      submission.adminGross = gross ?? submission.gross;
      submission.adminHandicap = handicap ?? submission.handicap;
      submission.adminNote = note;
      submission.net = submission.adminGross - submission.adminHandicap;
      submission.reviewedAt = new Date().toISOString();
      submission.reviewedBy = state.currentUser.email;

      if (button.dataset.auditAction === "approve") {
        submission.status = "approved";
        upsertScore(
          submission.roundId,
          submission.playerId,
          {
            gross: submission.adminGross,
            handicap: submission.adminHandicap,
            team: submission.team || "",
            courseId: submission.courseId,
            holeScores: submission.holeScores,
            submissionId: submission.id,
          },
          "Admin approved submission"
        );
        addAudit("approved", submission, note || "Submission approved");
        showToast("Submission approved");
      }
      if (button.dataset.auditAction === "reject") {
        submission.status = "rejected";
        addAudit("rejected", submission, note || "Submission rejected");
        showToast("Submission rejected");
      }
      saveState();
      renderAll();
    });
  }

  function bindRoster() {
    els.playerSearch.addEventListener("input", renderPlayers);
    els.addPlayerForm.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!isAdmin()) return;
      const name = cleanName(els.newPlayerName.value);
      if (!name) return;
      const id = uniqueId(slug(name), state.players.map((player) => player.id));
      state.players.push({
        id,
        name: name.toUpperCase(),
        email: "",
        startingHandicap: Number(els.newPlayerHandicap.value) || 0,
        cupPoints: 0,
      });
      els.newPlayerName.value = "";
      els.newPlayerHandicap.value = "3";
      addAudit("player_added", { playerId: id }, `Admin added ${name}`);
      saveState();
      renderAll();
      showToast("Player added");
    });
    els.playerBody.addEventListener("change", (event) => {
      if (!isAdmin()) return;
      const row = event.target.closest("tr[data-player-id]");
      if (!row) return;
      const player = getPlayer(row.dataset.playerId);
      if (!player) return;
      if (event.target.matches("[data-player-field='name']")) player.name = cleanName(event.target.value).toUpperCase() || player.name;
      if (event.target.matches("[data-player-field='email']")) player.email = normalizeEmail(event.target.value);
      if (event.target.matches("[data-player-field='handicap']")) player.startingHandicap = Number(event.target.value) || 0;
      addAudit("player_updated", { playerId: player.id }, `Admin updated ${player.name}`);
      saveState();
      renderAll();
    });
    els.playerBody.addEventListener("click", (event) => {
      const button = event.target.closest("[data-remove-player]");
      if (!button || !isAdmin()) return;
      const player = getPlayer(button.dataset.removePlayer);
      if (!player || !window.confirm(`Remove ${displayName(player.name)}?`)) return;
      state.players = state.players.filter((item) => item.id !== player.id);
      state.scores = state.scores.filter((score) => score.playerId !== player.id);
      state.scoreSubmissions = state.scoreSubmissions.filter((score) => score.playerId !== player.id);
      state.teeTimes.forEach((eventItem) => {
        eventItem.slots.forEach((slot) => {
          slot.players = slot.players.filter((playerId) => playerId !== player.id);
        });
      });
      addAudit("player_removed", { playerId: player.id }, `Admin removed ${player.name}`);
      saveState();
      renderAll();
      showToast("Player removed");
    });
  }

  function bindTeeTimes() {
    els.teeEventSelect.addEventListener("change", () => {
      state.selectedTeeEventId = els.teeEventSelect.value;
      saveState();
      renderTeeTimes();
    });
    els.addEventForm.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!isAdmin()) return;
      const title = cleanName(els.newEventTitle.value);
      const course = cleanName(els.newEventCourse.value);
      if (!title && !course) return;
      const eventTitle = title || `${formatInputDate(els.newEventDate.value)} - ${course}`;
      const id = uniqueId(slug(eventTitle), state.teeTimes.map((item) => item.id));
      state.teeTimes.push({
        id,
        title: eventTitle.toUpperCase(),
        date: els.newEventDate.value || null,
        course: course.toUpperCase(),
        slots: [],
      });
      state.selectedTeeEventId = id;
      els.newEventTitle.value = "";
      els.newEventDate.value = "";
      els.newEventCourse.value = "";
      addAudit("tee_event_added", { teeEventId: id }, `Admin added ${eventTitle}`);
      saveState();
      renderAll();
      showToast("Event added");
    });
    els.teeSlots.addEventListener("change", (event) => {
      if (!isAdmin()) return;
      const slotCard = event.target.closest("[data-slot-index]");
      const eventItem = currentTeeEvent();
      if (!slotCard || !eventItem) return;
      const slot = eventItem.slots[Number(slotCard.dataset.slotIndex)];
      if (!slot) return;
      if (event.target.matches("[data-slot-time]")) slot.time = event.target.value;
      if (event.target.matches("[data-slot-player]")) {
        const index = Number(event.target.dataset.slotPlayer);
        slot.players[index] = event.target.value;
        slot.players = slot.players.filter(Boolean);
      }
      addAudit("tee_slot_updated", { teeEventId: eventItem.id }, `Admin updated ${eventItem.title}`);
      saveState();
      renderTeeTimes();
      renderDashboard();
    });
    els.teeSlots.addEventListener("click", (event) => {
      const button = event.target.closest("[data-remove-slot]");
      const eventItem = currentTeeEvent();
      if (!button || !eventItem || !isAdmin()) return;
      eventItem.slots.splice(Number(button.dataset.removeSlot), 1);
      addAudit("tee_slot_removed", { teeEventId: eventItem.id }, `Admin removed tee slot`);
      saveState();
      renderTeeTimes();
      renderDashboard();
    });
    els.addSlotButton.addEventListener("click", () => {
      const eventItem = currentTeeEvent();
      if (!eventItem || !isAdmin()) return;
      eventItem.slots.push({ time: els.newSlotTime.value || "17:30", players: [] });
      addAudit("tee_slot_added", { teeEventId: eventItem.id }, `Admin added tee slot`);
      saveState();
      renderTeeTimes();
      renderDashboard();
    });
    els.removeEventButton.addEventListener("click", () => {
      const eventItem = currentTeeEvent();
      if (!eventItem || !isAdmin() || !window.confirm(`Remove ${eventItem.title}?`)) return;
      state.teeTimes = state.teeTimes.filter((item) => item.id !== eventItem.id);
      state.selectedTeeEventId = state.teeTimes[0]?.id || "";
      addAudit("tee_event_removed", { teeEventId: eventItem.id }, `Admin removed ${eventItem.title}`);
      saveState();
      renderAll();
      showToast("Event removed");
    });
  }

  function bindDataActions() {
    els.exportQuick.addEventListener("click", exportState);
    els.exportData.addEventListener("click", exportState);
    els.exportExcel.addEventListener("click", exportExcelWorkbook);
    els.importData.addEventListener("click", () => els.importInput.click());
    els.importInput.addEventListener("change", importState);
    els.resetData.addEventListener("click", () => {
      if (!isAdmin() || !window.confirm("Reset the app to the workbook seed?")) return;
      state = normalizeState(seed);
      saveState();
      renderAll();
      showToast("Workbook seed restored");
    });
    els.saveAccessButton.addEventListener("click", () => {
      if (!isAdmin()) return;
      state.access.adminEmails = parseEmailList(els.adminEmailsInput.value);
      state.access.inviteEmails = parseEmailList(els.inviteEmailsInput.value);
      if (state.currentUser?.email && !isAllowedEmail(state.currentUser.email)) state.currentUser = null;
      addAudit("access_updated", {}, "Admin updated access lists");
      saveState();
      renderAll();
      showToast("Access saved");
    });
  }

  function setView(viewId) {
    if (adminViews.has(viewId) && !isAdmin()) {
      showToast("Admin access required");
      viewId = "dashboard";
    }
    activeView = viewId;
    els.navButtons.forEach((button) => button.classList.toggle("is-active", button.dataset.view === viewId));
    els.views.forEach((view) => view.classList.toggle("is-active", view.id === viewId));
  }

  function renderAll() {
    ensureSelections();
    populateRoundSelect();
    populatePlayerRoundSelect();
    populateCourseSelect();
    populateTeeEventSelect();
    renderAuth();
    renderDashboard();
    renderLeaderboards();
    renderPlayerSubmission();
    renderScores();
    renderStandings();
    renderPlayers();
    renderAudit();
    renderTeeTimes();
    renderData();
    setView(activeView);
  }

  function renderAuth() {
    const signedIn = Boolean(state.currentUser?.email);
    els.signInForm.hidden = signedIn;
    els.authUser.hidden = !signedIn;
    if (signedIn) {
      els.signedInEmail.textContent = state.currentUser.email;
      els.signedInRole.textContent = isAdmin() ? "Admin" : "Player";
    }
    els.adminOnly.forEach((item) => {
      item.hidden = !isAdmin();
    });
    els.navButtons.forEach((button) => {
      if (adminViews.has(button.dataset.view)) button.hidden = !isAdmin();
    });
  }

  function renderDashboard() {
    const standings = buildStandings();
    const leader = standings[0];
    const pending = state.scoreSubmissions.filter((item) => item.status === "pending").length;
    const totalScores = state.scores.filter((score) => Number.isFinite(score.gross)).length;
    const bestNet = bestNetResult();
    const upcoming = upcomingEvents(3);

    els.kpiGrid.innerHTML = [
      kpiCard("Leader", leader ? displayName(leader.name) : "Open", leader ? `${formatNumber(leader.points)} pts` : `${state.players.length} players`),
      kpiCard("Scores Posted", totalScores, `${pending} pending review`),
      kpiCard("Best Net", bestNet ? formatNumber(bestNet.net) : "--", bestNet ? displayName(bestNet.player.name) : "Awaiting scores"),
      kpiCard("Next Tee Time", upcoming[0] ? formatShortDate(upcoming[0].date) : "--", upcoming[0] ? upcoming[0].course : "Schedule loaded"),
    ].join("");

    renderBarChart(
      els.leaderboardChart,
      standings.slice(0, 10).filter((item) => item.points > 0),
      (item) => displayName(item.name),
      (item) => item.points,
      "points"
    );
    renderLineChart(
      els.roundChart,
      state.rounds.map((round) => {
        const results = calculateRoundResults(round.id);
        return { label: round.label.replace("Playoff", "P"), value: results.entries.length };
      }),
      "scores"
    );
    renderInsights(standings);
    renderUpcoming(upcoming);
  }

  function renderLeaderboards() {
    const round = getRound(currentLeaderboardRoundId());
    const metric = state.selectedLeaderboardMetric || "net";
    const metricLabel = metric === "gross" ? "Gross" : "Net";
    if (!round) return;

    const weekly = calculateMetricRoundResults(round.id, metric).entries;
    const season = buildMetricSeasonLeaderboard(metric);
    els.weeklyLeaderboardKicker.textContent = `${round.label} / ${formatShortDate(round.date)}`;
    els.weeklyLeaderboardTitle.textContent = `Weekly ${metricLabel}`;
    els.seasonLeaderboardTitle.textContent = `Season ${metricLabel}`;
    renderLeaderboardList(els.weeklyLeaderboardTable, weekly, {
      mode: "weekly",
      metric,
      limit: 20,
      empty: "No approved scores for this round yet.",
    });
    renderLeaderboardList(els.seasonLeaderboardTable, season, {
      mode: "season",
      metric,
      limit: 20,
      empty: "Season leaderboard will populate as scores are approved.",
    });
    renderLeaderboardList(els.weeklyNetMini, calculateMetricRoundResults(round.id, "net").entries, {
      mode: "weekly",
      metric: "net",
      limit: 5,
      mini: true,
      empty: "No scores",
    });
    renderLeaderboardList(els.weeklyGrossMini, calculateMetricRoundResults(round.id, "gross").entries, {
      mode: "weekly",
      metric: "gross",
      limit: 5,
      mini: true,
      empty: "No scores",
    });
    renderLeaderboardList(els.seasonNetMini, buildMetricSeasonLeaderboard("net"), {
      mode: "season",
      metric: "net",
      limit: 5,
      mini: true,
      empty: "No scores",
    });
    renderLeaderboardList(els.seasonGrossMini, buildMetricSeasonLeaderboard("gross"), {
      mode: "season",
      metric: "gross",
      limit: 5,
      mini: true,
      empty: "No scores",
    });
  }

  function renderLeaderboardList(container, rows, options) {
    const visible = rows.slice(0, options.limit || rows.length);
    if (!visible.length) {
      container.innerHTML = `<div class="empty-state">${escapeHtml(options.empty || "No leaderboard data")}</div>`;
      return;
    }
    const cssClass = options.mini ? "leaderboard-list mini-list" : "leaderboard-list";
    container.innerHTML = `<div class="${cssClass}">${visible
      .map((item) => {
        const name = item.player ? displayName(item.player.name) : displayName(item.name);
        const primary = options.mode === "season" ? item.points : item.value;
        const primaryLabel = options.mode === "season" ? "pts" : options.metric;
        const detail =
          options.mode === "season"
            ? `${item.rounds} rounds`
            : `${formatNumber(item.points)} pts`;
        return `
          <div class="leaderboard-row">
            <span class="leaderboard-rank">${item.rank}</span>
            <strong>${escapeHtml(name)}</strong>
            <span class="leaderboard-score">${formatNumber(primary)}<small>${escapeHtml(primaryLabel)} / ${escapeHtml(detail)}</small></span>
          </div>
        `;
      })
      .join("")}</div>`;
  }

  function renderPlayerSubmission() {
    const player = currentMappedPlayer();
    const round = getRound(currentPlayerRoundId());
    const course = currentCourse();
    const signedIn = Boolean(state.currentUser?.email);
    const existing = player && round ? latestSubmissionFor(player.id, round.id) : null;
    els.playerScoreForm.hidden = !signedIn || !player;
    els.playerLockPanel.hidden = signedIn && player;
    if (!signedIn) {
      els.playerLockPanel.innerHTML = `<strong>Sign in with your Clemson email to submit a score.</strong>`;
      return;
    }
    if (!player) {
      els.playerLockPanel.innerHTML = `<strong>No roster match for ${escapeHtml(state.currentUser.email)}.</strong><span>Ask an admin to add this email to your player profile.</span>`;
      return;
    }
    els.playerSubmitName.textContent = `${displayName(player.name)} / ${state.currentUser.email}`;
    const handicap = round ? handicapForRound(player.id, round.id) : player.startingHandicap;
    els.playerNextHandicap.textContent = formatNumber(handicap);
    const holes = existing?.status === "pending" || existing?.status === "rejected" ? existing.holeScores : [];
    els.playerScorecardGrid.innerHTML = course
      ? course.holes
          .map(
            (hole, index) => `
              <label class="hole-field">
                <span>Hole ${hole.number}</span>
                <small>Par ${hole.par}</small>
                <input data-hole-score="${index}" type="number" min="1" step="1" value="${holes[index] || ""}">
              </label>
            `
          )
          .join("")
      : "";
    if (existing) {
      els.playerSubmissionNote.value = existing.adminNote || "";
    }
    updatePlayerScorePreview();
  }

  function updatePlayerScorePreview() {
    const player = currentMappedPlayer();
    const round = getRound(currentPlayerRoundId());
    const holes = readHoleScores();
    const gross = holes.reduce((sum, score) => sum + (Number.isFinite(score) ? score : 0), 0);
    els.playerGrossTotal.textContent = formatNumber(gross);
    if (player && round) {
      const next = nextHandicapFromScore(player.id, round.id, gross || null);
      els.playerNextHandicap.textContent = formatNumber(next);
    }
  }

  function renderScores() {
    const round = getRound(currentRoundId());
    if (!round) return;
    const query = els.scoreSearch.value.trim().toLowerCase();
    const results = calculateRoundResults(round.id);
    const resultByPlayer = new Map(results.entries.map((entry) => [entry.playerId, entry]));
    const players = state.players
      .filter((player) => !query || player.name.toLowerCase().includes(query))
      .sort((a, b) => a.name.localeCompare(b.name));
    const teamRound = round.scoring === "team";
    const editLock = isAdmin() ? "" : "disabled";
    els.clearRoundButton.hidden = !isAdmin();
    document.querySelectorAll(".team-column").forEach((cell) => {
      cell.style.display = teamRound ? "" : "none";
    });
    els.scoreSummary.innerHTML = [
      summaryItem(round.label, formatLongDate(round.date)),
      summaryItem(round.format, titleCase(round.scoring.replace("playoff", "playoff "))),
      summaryItem(results.entries.length, "approved scores"),
      summaryItem(results.entries[0] ? displayName(getPlayer(results.entries[0].playerId).name) : "--", "round leader"),
    ].join("");
    els.scoreTableBody.innerHTML = players
      .map((player) => {
        const score = findScore(round.id, player.id);
        const result = resultByPlayer.get(player.id);
        const handicap = score?.handicap ?? handicapForRound(player.id, round.id);
        return `
          <tr data-player-id="${escapeHtml(player.id)}">
            <td><span class="player-name"><span class="player-dot"></span>${escapeHtml(displayName(player.name))}</span></td>
            <td><input data-score-field="handicap" type="number" step="1" min="0" value="${escapeAttr(handicap)}" aria-label="Handicap for ${escapeAttr(player.name)}" ${editLock}></td>
            <td><input data-score-field="gross" type="number" step="1" min="0" value="${score?.gross ?? ""}" aria-label="Score for ${escapeAttr(player.name)}" ${editLock}></td>
            <td class="team-column" style="${teamRound ? "" : "display:none"}"><input data-score-field="team" list="teamOptions" value="${escapeAttr(score?.team || "")}" aria-label="Team for ${escapeAttr(player.name)}" ${editLock}></td>
            <td>${result ? formatNumber(result.net) : "--"}</td>
            <td>${result ? `<span class="rank-pill">${result.rank}</span>` : "--"}</td>
            <td>${result ? formatNumber(result.points) : "--"}</td>
          </tr>
        `;
      })
      .join("");
  }

  function renderStandings() {
    const query = els.standingsSearch.value.trim().toLowerCase();
    const standings = buildStandings().filter((item) => !query || item.name.toLowerCase().includes(query));
    els.standingsBody.innerHTML = standings
      .map(
        (item) => `
        <tr>
          <td><span class="rank-pill">${item.rank}</span></td>
          <td><span class="player-name"><span class="player-dot"></span>${escapeHtml(displayName(item.name))}</span></td>
          <td>${formatNumber(item.points)}</td>
          <td>${item.rounds}</td>
          <td>${item.rounds ? formatNumber(item.avgNet) : "--"}</td>
          <td>${item.bestNet === null ? "--" : formatNumber(item.bestNet)}</td>
          <td>${formatNumber(item.currentHandicap)}</td>
          <td>${trendPill(item.trend)}</td>
        </tr>
      `
      )
      .join("");
  }

  function renderPlayers() {
    const query = els.playerSearch.value.trim().toLowerCase();
    const standings = new Map(buildStandings().map((item) => [item.id, item]));
    const players = state.players
      .filter((player) => !query || player.name.toLowerCase().includes(query) || player.email.toLowerCase().includes(query))
      .sort((a, b) => a.name.localeCompare(b.name));
    els.playerBody.innerHTML = players
      .map((player) => {
        const standing = standings.get(player.id);
        return `
          <tr data-player-id="${escapeHtml(player.id)}">
            <td><input data-player-field="name" value="${escapeAttr(player.name)}" aria-label="Player name"></td>
            <td><input data-player-field="email" type="email" value="${escapeAttr(player.email)}" placeholder="name@clemson.edu" aria-label="Player email"></td>
            <td><input data-player-field="handicap" type="number" min="0" step="1" value="${escapeAttr(player.startingHandicap)}" aria-label="Starting handicap"></td>
            <td>${standing?.rounds || 0}</td>
            <td>${formatNumber(standing?.points || 0)}</td>
            <td><button class="ghost-button danger" data-remove-player="${escapeAttr(player.id)}" type="button">Remove</button></td>
          </tr>
        `;
      })
      .join("");
  }

  function renderAudit() {
    const isLocked = !isAdmin();
    els.adminLockPanel.hidden = !isLocked;
    els.adminLockPanel.innerHTML = isLocked ? `<strong>Admin access required.</strong>` : "";
    const filter = els.auditStatusFilter.value || "pending";
    const submissions = state.scoreSubmissions
      .filter((item) => filter === "all" || item.status === filter)
      .sort((a, b) => String(b.submittedAt).localeCompare(String(a.submittedAt)));
    els.auditBody.innerHTML = submissions.length
      ? submissions.map(auditRow).join("")
      : `<tr><td colspan="10">No submissions match this filter.</td></tr>`;
    els.auditLog.innerHTML = state.auditLog
      .slice()
      .sort((a, b) => String(b.at).localeCompare(String(a.at)))
      .slice(0, 50)
      .map(
        (item) => `
        <div class="audit-log-item">
          <strong>${escapeHtml(item.action)}</strong>
          <span>${escapeHtml(formatDateTime(item.at))} / ${escapeHtml(item.actor || "system")}</span>
          <p>${escapeHtml(item.note || "")}</p>
        </div>
      `
      )
      .join("");
  }

  function auditRow(submission) {
    const player = getPlayer(submission.playerId);
    const round = getRound(submission.roundId);
    const course = getCourse(submission.courseId);
    const disabled = submission.status !== "pending" ? "disabled" : "";
    return `
      <tr data-submission-id="${escapeAttr(submission.id)}">
        <td>${escapeHtml(formatDateTime(submission.submittedAt))}</td>
        <td>${escapeHtml(player ? displayName(player.name) : "Unknown")}</td>
        <td>${escapeHtml(round?.label || submission.roundId)}</td>
        <td>${escapeHtml(course?.name || submission.courseId || "")}</td>
        <td><input data-admin-gross type="number" min="0" step="1" value="${escapeAttr(submission.adminGross ?? submission.gross)}" ${disabled}></td>
        <td><input data-admin-handicap type="number" min="0" step="1" value="${escapeAttr(submission.adminHandicap ?? submission.handicap)}" ${disabled}></td>
        <td>${formatNumber((submission.adminGross ?? submission.gross) - (submission.adminHandicap ?? submission.handicap))}</td>
        <td><span class="status-pill ${escapeAttr(submission.status)}">${escapeHtml(submission.status)}</span></td>
        <td><input data-admin-note value="${escapeAttr(submission.adminNote || "")}" ${disabled}></td>
        <td class="audit-actions">
          <button class="ghost-button" data-audit-action="approve" data-submission-id="${escapeAttr(submission.id)}" type="button" ${disabled}>Approve</button>
          <button class="ghost-button danger" data-audit-action="reject" data-submission-id="${escapeAttr(submission.id)}" type="button" ${disabled}>Reject</button>
        </td>
      </tr>
    `;
  }

  function renderTeeTimes() {
    populateTeeEventSelect();
    const eventItem = currentTeeEvent();
    if (!eventItem) {
      els.teeEventMeta.innerHTML = `<p>No tee events</p>`;
      els.teeSlots.innerHTML = "";
      return;
    }
    els.teeEventMeta.innerHTML = `<h3>${escapeHtml(eventItem.title)}</h3><p>${escapeHtml(formatLongDate(eventItem.date))} ${eventItem.course ? " / " + escapeHtml(eventItem.course) : ""}</p>`;
    els.teeSlots.innerHTML =
      eventItem.slots
        .map(
          (slot, slotIndex) => `
        <article class="tee-slot" data-slot-index="${slotIndex}">
          <div class="slot-header">
            <label class="field small-field">
              <span>Time</span>
              <input data-slot-time type="time" value="${escapeAttr(slot.time || "")}" ${isAdmin() ? "" : "disabled"}>
            </label>
            <button class="ghost-button danger" data-remove-slot="${slotIndex}" type="button" ${isAdmin() ? "" : "hidden"}>Remove</button>
          </div>
          <div class="slot-players">
            ${[0, 1, 2, 3].map((index) => playerSelect(slot.players[index] || "", index)).join("")}
          </div>
        </article>
      `
        )
        .join("") || `<div class="empty-state">No tee slots</div>`;
  }

  function renderData() {
    els.sourceWorkbook.textContent = state.sourceWorkbook || "Workbook seed loaded";
    els.dataSummary.textContent = `${state.players.length} players, ${state.rounds.length} scoring rounds, ${state.teeTimes.length} tee-time events, ${state.scoreSubmissions.length} score submissions`;
    els.adminEmailsInput.value = state.access.adminEmails.join("\n");
    els.inviteEmailsInput.value = state.access.inviteEmails.join("\n");
  }

  function populateRoundSelect() {
    const selected = currentRoundId();
    els.roundSelect.innerHTML = state.rounds
      .map((round) => `<option value="${escapeAttr(round.id)}">${escapeHtml(round.label)} - ${escapeHtml(formatShortDate(round.date))}</option>`)
      .join("");
    els.roundSelect.value = selected;
  }

  function populateLeaderboardRoundSelect() {
    const selected = currentLeaderboardRoundId();
    els.leaderboardRoundSelect.innerHTML = state.rounds
      .map((round) => `<option value="${escapeAttr(round.id)}">${escapeHtml(round.label)} - ${escapeHtml(formatShortDate(round.date))}</option>`)
      .join("");
    els.leaderboardRoundSelect.value = selected;
    els.leaderboardMetricSelect.value = state.selectedLeaderboardMetric || "net";
  }

  function populatePlayerRoundSelect() {
    const selected = currentPlayerRoundId();
    els.playerRoundSelect.innerHTML = state.rounds
      .map((round) => `<option value="${escapeAttr(round.id)}">${escapeHtml(round.label)} - ${escapeHtml(formatShortDate(round.date))}</option>`)
      .join("");
    els.playerRoundSelect.value = selected;
  }

  function populateCourseSelect() {
    const selected = currentCourseId();
    els.playerCourseSelect.innerHTML = state.courseScorecards
      .map((course) => `<option value="${escapeAttr(course.id)}">${escapeHtml(course.name)}</option>`)
      .join("");
    els.playerCourseSelect.value = selected;
  }

  function populateTeeEventSelect() {
    ensureSelections();
    els.teeEventSelect.innerHTML = state.teeTimes
      .map((eventItem) => `<option value="${escapeAttr(eventItem.id)}">${escapeHtml(formatShortDate(eventItem.date))} - ${escapeHtml(eventItem.course || eventItem.title)}</option>`)
      .join("");
    els.teeEventSelect.value = state.selectedTeeEventId || "";
  }

  function populateTeamOptions() {
    els.teamOptions.innerHTML = Array.from({ length: 18 }, (_, index) => `<option value="Team ${index + 1}"></option>`).join("");
  }

  function playerSelect(selectedPlayerId, index) {
    const options = [`<option value="">Open</option>`].concat(
      state.players
        .slice()
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((player) => `<option value="${escapeAttr(player.id)}" ${player.id === selectedPlayerId ? "selected" : ""}>${escapeHtml(displayName(player.name))}</option>`)
    );
    return `<select data-slot-player="${index}" aria-label="Slot player ${index + 1}" ${isAdmin() ? "" : "disabled"}>${options.join("")}</select>`;
  }

  function calculateRoundResults(roundId) {
    const round = getRound(roundId);
    const rawEntries = state.scores
      .filter((score) => score.roundId === roundId && Number.isFinite(score.gross))
      .map((score) => {
        const player = getPlayer(score.playerId);
        if (!player) return null;
        const handicap = Number.isFinite(score.handicap) ? score.handicap : handicapForRound(player.id, roundId);
        return {
          playerId: player.id,
          player,
          gross: score.gross,
          handicap,
          team: cleanName(score.team || ""),
          net: score.gross - handicap,
          rank: null,
          points: 0,
        };
      })
      .filter(Boolean);

    if (!round || round.scoring !== "team") {
      const ranked = rankEntries(rawEntries, "net", "desc");
      applyIndividualPoints(ranked, round?.scoring || "individual");
      return { entries: ranked, teams: [] };
    }

    const grouped = new Map();
    rawEntries.forEach((entry) => {
      const key = entry.team || "Unassigned";
      if (!grouped.has(key)) grouped.set(key, []);
      grouped.get(key).push(entry);
    });
    const teams = Array.from(grouped, ([team, entries]) => ({
      team,
      entries,
      net: average(entries.map((entry) => entry.net)),
      rank: null,
      points: 0,
    }));
    const rankedTeams = rankEntries(teams, "net", "desc");
    const tieCounts = countRanks(rankedTeams);
    rankedTeams.forEach((team) => {
      team.points = pointsForTie("team", team.rank, tieCounts.get(team.rank), true);
      team.entries.forEach((entry) => {
        entry.rank = team.rank;
        entry.points = team.points;
      });
    });
    const entries = rawEntries.sort((a, b) => a.rank - b.rank || b.net - a.net || a.player.name.localeCompare(b.player.name));
    return { entries, teams: rankedTeams };
  }

  function calculateMetricRoundResults(roundId, metric) {
    const round = getRound(roundId);
    const valueKey = metric === "gross" ? "gross" : "net";
    const rawEntries = state.scores
      .filter((score) => score.roundId === roundId && Number.isFinite(score.gross))
      .map((score) => {
        const player = getPlayer(score.playerId);
        if (!player) return null;
        const handicap = Number.isFinite(score.handicap) ? score.handicap : handicapForRound(player.id, roundId);
        const net = score.gross - handicap;
        return {
          playerId: player.id,
          player,
          gross: score.gross,
          handicap,
          net,
          value: valueKey === "gross" ? score.gross : net,
          team: cleanName(score.team || ""),
          rank: null,
          points: 0,
        };
      })
      .filter(Boolean);

    if (!round || round.scoring !== "team") {
      const ranked = rankEntries(rawEntries, "value", "desc");
      applyIndividualPoints(ranked, round?.scoring || "individual");
      return { entries: ranked, teams: [] };
    }

    const grouped = new Map();
    rawEntries.forEach((entry) => {
      const key = entry.team || "Unassigned";
      if (!grouped.has(key)) grouped.set(key, []);
      grouped.get(key).push(entry);
    });
    const teams = Array.from(grouped, ([team, entries]) => ({
      team,
      entries,
      value: average(entries.map((entry) => entry.value)),
      rank: null,
      points: 0,
    }));
    const rankedTeams = rankEntries(teams, "value", "desc");
    const tieCounts = countRanks(rankedTeams);
    rankedTeams.forEach((team) => {
      team.points = pointsForTie("team", team.rank, tieCounts.get(team.rank), true);
      team.entries.forEach((entry) => {
        entry.rank = team.rank;
        entry.points = team.points;
      });
    });
    const entries = rawEntries.sort((a, b) => a.rank - b.rank || b.value - a.value || a.player.name.localeCompare(b.player.name));
    return { entries, teams: rankedTeams };
  }

  function buildMetricSeasonLeaderboard(metric) {
    const stats = new Map(
      state.players.map((player) => [
        player.id,
        {
          id: player.id,
          name: player.name,
          player,
          points: metric === "net" ? Number(player.cupPoints) || 0 : 0,
          rounds: 0,
          totalValue: 0,
          bestValue: null,
          rank: null,
        },
      ])
    );
    state.rounds.forEach((round) => {
      calculateMetricRoundResults(round.id, metric).entries.forEach((entry) => {
        const item = stats.get(entry.playerId);
        if (!item) return;
        item.points += entry.points;
        item.rounds += 1;
        item.totalValue += entry.value;
        item.bestValue = item.bestValue === null ? entry.value : Math.max(item.bestValue, entry.value);
      });
    });
    const rows = Array.from(stats.values())
      .filter((item) => item.rounds > 0 || item.points > 0)
      .map((item) => ({
        ...item,
        value: item.points,
        averageValue: item.rounds ? item.totalValue / item.rounds : 0,
      }))
      .sort((a, b) => b.points - a.points || b.averageValue - a.averageValue || a.name.localeCompare(b.name));
    let lastPoints = null;
    let lastRank = 0;
    rows.forEach((item, index) => {
      if (lastPoints !== null && nearlyEqual(item.points, lastPoints)) {
        item.rank = lastRank;
      } else {
        item.rank = index + 1;
        lastRank = item.rank;
        lastPoints = item.points;
      }
    });
    return rows;
  }

  function applyIndividualPoints(entries, scoring) {
    const tieCounts = countRanks(entries);
    entries.forEach((entry) => {
      entry.points = pointsForTie(scoring, entry.rank, tieCounts.get(entry.rank), false);
    });
  }

  function rankEntries(items, valueKey, direction) {
    const sorted = items.slice().sort((a, b) => {
      const delta = direction === "asc" ? a[valueKey] - b[valueKey] : b[valueKey] - a[valueKey];
      return delta || (a.player?.name || a.team || "").localeCompare(b.player?.name || b.team || "");
    });
    let lastValue = null;
    let lastRank = 0;
    sorted.forEach((item, index) => {
      const value = item[valueKey];
      if (lastValue !== null && nearlyEqual(value, lastValue)) {
        item.rank = lastRank;
      } else {
        item.rank = index + 1;
        lastRank = item.rank;
        lastValue = value;
      }
    });
    return sorted;
  }

  function countRanks(entries) {
    const counts = new Map();
    entries.forEach((entry) => counts.set(entry.rank, (counts.get(entry.rank) || 0) + 1));
    return counts;
  }

  function pointsForTie(scoring, rank, count, teamRound) {
    const positions = [];
    if (teamRound) {
      const base = 1 + (rank - 1) * 2;
      for (let index = 0; index < count; index += 1) positions.push(base + index * 2);
    } else {
      for (let index = 0; index < count; index += 1) positions.push(rank + index);
    }
    return average(positions.map((position) => pointsForPosition(scoring, position)));
  }

  function pointsForPosition(scoring, position) {
    const table = state.pointsRules[scoring] || state.pointsRules.individual || [];
    const exact = table.find((item) => item.position === position);
    if (exact) return exact.points;
    if (!table.length) return 0;
    return table[table.length - 1].points || 0;
  }

  function buildStandings() {
    const stats = new Map(
      state.players.map((player) => [
        player.id,
        {
          id: player.id,
          name: player.name,
          points: Number(player.cupPoints) || 0,
          rounds: 0,
          netTotal: 0,
          bestNet: null,
          currentHandicap: handicapAfterApprovedScores(player.id),
          pointsByRound: [],
          rank: null,
        },
      ])
    );

    state.rounds.forEach((round) => {
      calculateRoundResults(round.id).entries.forEach((entry) => {
        const item = stats.get(entry.playerId);
        if (!item) return;
        item.points += entry.points;
        item.rounds += 1;
        item.netTotal += entry.net;
        item.bestNet = item.bestNet === null ? entry.net : Math.max(item.bestNet, entry.net);
        item.pointsByRound.push(entry.points);
      });
    });

    const standings = Array.from(stats.values())
      .map((item) => {
        const recent = item.pointsByRound.slice(-3);
        const previous = item.pointsByRound.slice(-6, -3);
        const trend = recent.length && previous.length ? average(recent) - average(previous) : recent.length ? average(recent) : 0;
        return {
          ...item,
          avgNet: item.rounds ? item.netTotal / item.rounds : 0,
          avgPoints: item.rounds ? item.points / item.rounds : 0,
          trend,
        };
      })
      .sort((a, b) => b.points - a.points || b.avgNet - a.avgNet || a.name.localeCompare(b.name));

    let lastPoints = null;
    let lastRank = 0;
    standings.forEach((item, index) => {
      if (lastPoints !== null && nearlyEqual(item.points, lastPoints)) {
        item.rank = lastRank;
      } else {
        item.rank = index + 1;
        lastRank = item.rank;
        lastPoints = item.points;
      }
    });
    return standings;
  }

  function handicapForRound(playerId, roundId) {
    const player = getPlayer(playerId);
    const targetIndex = state.rounds.findIndex((round) => round.id === roundId);
    if (!player || targetIndex < 0) return 0;
    const targetRound = state.rounds[targetIndex];
    if (targetRound.scoring.startsWith("playoff")) return playoffHandicap(playerId);
    let handicap = player.startingHandicap;
    for (let index = 0; index < targetIndex; index += 1) {
      const round = state.rounds[index];
      if (round.scoring.startsWith("playoff")) continue;
      const score = findScore(round.id, playerId);
      if (score && Number.isFinite(score.gross) && score.gross > 0) {
        handicap = nextRegularHandicap(handicap, score.gross);
      }
    }
    return handicap;
  }

  function nextHandicapFromScore(playerId, roundId, gross) {
    const round = getRound(roundId);
    const current = handicapForRound(playerId, roundId);
    if (!round || !Number.isFinite(gross) || gross <= 0) return current;
    if (round.scoring.startsWith("playoff")) return current;
    return nextRegularHandicap(current, gross);
  }

  function handicapAfterApprovedScores(playerId) {
    const playedRoundIds = new Set(state.scores.filter((score) => score.playerId === playerId && Number.isFinite(score.gross)).map((score) => score.roundId));
    const lastPlayedRound = state.rounds.filter((round) => playedRoundIds.has(round.id)).at(-1);
    if (!lastPlayedRound) return getPlayer(playerId)?.startingHandicap || 0;
    const score = findScore(lastPlayedRound.id, playerId);
    return nextHandicapFromScore(playerId, lastPlayedRound.id, score?.gross);
  }

  function nextRegularHandicap(currentHandicap, grossScore) {
    return Math.floor(Math.max(3, currentHandicap + (grossScore - currentHandicap) / 2));
  }

  function playoffHandicap(playerId) {
    const player = getPlayer(playerId);
    const regularScores = state.rounds
      .filter((round) => !round.scoring.startsWith("playoff"))
      .map((round) => findScore(round.id, playerId)?.gross)
      .filter((value) => Number.isFinite(value) && value > 0);
    if (!regularScores.length) return player?.startingHandicap || 0;
    return Math.max(3, Math.round(average(regularScores)));
  }

  function upsertScore(roundId, playerId, patch, auditNote) {
    let score = findScore(roundId, playerId);
    if (!score) {
      score = { roundId, playerId, gross: null, handicap: handicapForRound(playerId, roundId), team: "" };
      state.scores.push(score);
    }
    Object.assign(score, patch);
    if (auditNote) addAudit("score_updated", { roundId, playerId }, auditNote);
    if (score.gross === null && !score.team && score.handicap === handicapForRound(playerId, roundId)) {
      state.scores = state.scores.filter((item) => item !== score);
    }
  }

  function addAudit(action, subject, note) {
    state.auditLog.push({
      id: makeId("audit"),
      at: new Date().toISOString(),
      actor: state.currentUser?.email || "system",
      action,
      subjectId: subject?.id || subject?.playerId || subject?.roundId || "",
      note: note || "",
    });
  }

  function findScore(roundId, playerId) {
    return state.scores.find((score) => score.roundId === roundId && score.playerId === playerId);
  }

  function latestSubmissionFor(playerId, roundId) {
    return state.scoreSubmissions
      .filter((item) => item.playerId === playerId && item.roundId === roundId)
      .sort((a, b) => String(b.submittedAt).localeCompare(String(a.submittedAt)))[0];
  }

  function getRound(roundId) {
    return state.rounds.find((round) => round.id === roundId);
  }

  function getPlayer(playerId) {
    return state.players.find((player) => player.id === playerId);
  }

  function getCourse(courseId) {
    return state.courseScorecards.find((course) => course.id === courseId);
  }

  function currentMappedPlayer() {
    if (!state.currentUser?.email) return null;
    return playerForEmail(state.currentUser.email);
  }

  function playerForEmail(email) {
    const normalized = normalizeEmail(email);
    const exact = state.players.find((player) => normalizeEmail(player.email) === normalized);
    if (exact) return exact;
    const local = normalized.split("@")[0];
    return state.players.find((player) => player.id === local) || null;
  }

  function currentRoundId() {
    ensureSelections();
    return state.selectedRoundId;
  }

  function currentPlayerRoundId() {
    ensureSelections();
    return state.selectedPlayerRoundId;
  }

  function currentLeaderboardRoundId() {
    ensureSelections();
    return state.selectedLeaderboardRoundId;
  }

  function currentCourseId() {
    ensureSelections();
    return state.selectedCourseId;
  }

  function currentCourse() {
    return getCourse(currentCourseId());
  }

  function currentTeeEvent() {
    ensureSelections();
    return state.teeTimes.find((item) => item.id === state.selectedTeeEventId);
  }

  function ensureSelections() {
    if (!state.selectedRoundId || !getRound(state.selectedRoundId)) state.selectedRoundId = state.rounds[0]?.id || "";
    if (!state.selectedLeaderboardRoundId || !getRound(state.selectedLeaderboardRoundId)) state.selectedLeaderboardRoundId = state.selectedRoundId || state.rounds[0]?.id || "";
    if (!state.selectedLeaderboardMetric) state.selectedLeaderboardMetric = "net";
    if (!state.selectedPlayerRoundId || !getRound(state.selectedPlayerRoundId)) state.selectedPlayerRoundId = state.rounds[0]?.id || "";
    if (!state.selectedCourseId || !getCourse(state.selectedCourseId)) state.selectedCourseId = state.courseScorecards[0]?.id || "";
    if (!state.selectedTeeEventId || !state.teeTimes.some((item) => item.id === state.selectedTeeEventId)) {
      state.selectedTeeEventId = state.teeTimes[0]?.id || "";
    }
  }

  function readHoleScores() {
    return Array.from(els.playerScorecardGrid.querySelectorAll("[data-hole-score]")).map((input) => parseOptionalNumber(input.value));
  }

  function isAllowedEmail(email) {
    const normalized = normalizeEmail(email);
    if (!normalized.includes("@")) return false;
    return normalized.endsWith("@clemson.edu") || state.access.inviteEmails.includes(normalized);
  }

  function isAdminEmail(email) {
    return state.access.adminEmails.includes(normalizeEmail(email));
  }

  function isAdmin() {
    return state.currentUser?.email && isAdminEmail(state.currentUser.email);
  }

  function exportState() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    downloadBlob(blob, `clemson-golf-league-${state.season || 2026}.json`);
    showToast("Backup downloaded");
  }

  function exportExcelWorkbook() {
    const standings = buildStandings();
    const scores = state.rounds.flatMap((round) =>
      calculateRoundResults(round.id).entries.map((entry) => [
        round.label,
        round.date || "",
        displayName(entry.player.name),
        entry.gross,
        entry.handicap,
        entry.net,
        entry.rank,
        entry.points,
      ])
    );
    const workbook = spreadsheetXml([
      worksheetXml("Net Standings", [["Rank", "Player", "Points", "Rounds", "Avg Net", "Best Net", "Current Hcp"]].concat(
        standings.map((item) => [item.rank, displayName(item.name), item.points, item.rounds, item.avgNet, item.bestNet ?? "", item.currentHandicap])
      )),
      worksheetXml("Gross Standings", [["Rank", "Player", "Gross Points", "Rounds", "Avg Gross", "Best Gross"]].concat(
        buildMetricSeasonLeaderboard("gross").map((item) => [item.rank, displayName(item.name), item.points, item.rounds, item.averageValue, item.bestValue ?? ""])
      )),
      worksheetXml("Scores", [["Round", "Date", "Player", "Gross", "Handicap", "Net", "Rank", "Points"]].concat(scores)),
      worksheetXml("Submissions", [["Status", "Submitted", "Player", "Email", "Round", "Course", "Gross", "Handicap", "Net", "Reviewer", "Note"]].concat(
        state.scoreSubmissions.map((item) => {
          const player = getPlayer(item.playerId);
          const round = getRound(item.roundId);
          const course = getCourse(item.courseId);
          return [item.status, item.submittedAt, player ? displayName(player.name) : item.playerId, item.email, round?.label || item.roundId, course?.name || item.courseId, item.adminGross ?? item.gross, item.adminHandicap ?? item.handicap, (item.adminGross ?? item.gross) - (item.adminHandicap ?? item.handicap), item.reviewedBy || "", item.adminNote || ""];
        })
      )),
      worksheetXml("Roster", [["Player", "Email", "Starting Hcp", "Current Hcp"]].concat(
        state.players.map((player) => [displayName(player.name), player.email || "", player.startingHandicap, handicapAfterApprovedScores(player.id)])
      )),
      worksheetXml("Audit", [["At", "Actor", "Action", "Subject", "Note"]].concat(
        state.auditLog.map((item) => [item.at, item.actor, item.action, item.subjectId, item.note])
      )),
    ]);
    downloadBlob(new Blob([workbook], { type: "application/vnd.ms-excel" }), `clemson-golf-league-${state.season || 2026}.xls`);
    showToast("Excel export downloaded");
  }

  function importState(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const payload = JSON.parse(reader.result);
        if (!payload.players || !payload.rounds) throw new Error("Invalid league file");
        state = normalizeState(payload);
        saveState();
        renderAll();
        showToast("Backup loaded");
      } catch (error) {
        showToast("Backup could not be loaded");
      }
    };
    reader.readAsText(file);
    event.target.value = "";
  }

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (saved && saved.players && saved.rounds) {
        const normalized = normalizeState(saved);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
        return normalized;
      }
    } catch (error) {
      localStorage.removeItem(STORAGE_KEY);
    }
    return normalizeState(seed);
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function normalizeState(input) {
    const copy = JSON.parse(JSON.stringify(input || {}));
    const access = {
      adminEmails: uniqueEmails((copy.access?.adminEmails || DEFAULT_ADMINS).concat(DEFAULT_ADMINS)),
      inviteEmails: uniqueEmails(copy.access?.inviteEmails || []),
    };
    const players = (copy.players || []).map((player) => {
      const id = player.id || slug(player.name);
      return {
        id,
        name: cleanName(player.name || "Player").toUpperCase(),
        email: normalizeEmail(player.email || seedEmailById.get(id) || ""),
        startingHandicap: Number(player.startingHandicap) || 0,
        cupPoints: Number(player.cupPoints) || 0,
      };
    });
    const playerByName = new Map(players.map((player) => [player.name.toLowerCase(), player.id]));
    const teeTimes = (copy.teeTimes || []).map((eventItem) => ({
      ...eventItem,
      id: eventItem.id || slug(eventItem.title || eventItem.course || "event"),
      title: cleanName(eventItem.title || eventItem.course || "Tee Event").toUpperCase(),
      course: cleanName(eventItem.course || ""),
      date: eventItem.date || null,
      slots: (eventItem.slots || []).map((slot) => ({
        time: slot.time || "",
        players: (slot.players || [])
          .map((player) => playerByName.get(String(player).toLowerCase()) || player)
          .filter(Boolean)
          .slice(0, 4),
      })),
    }));
    return {
      leagueName: copy.leagueName || "Clemson Athletics Golf League",
      season: copy.season || 2026,
      sourceWorkbook: copy.sourceWorkbook || "",
      extractedOn: copy.extractedOn || "",
      access,
      currentUser: copy.currentUser || null,
      players,
      rounds: copy.rounds || [],
      pointsRules: copy.pointsRules || {},
      teeTimes,
      courseScorecards: normalizeScorecards(copy.courseScorecards),
      scores: (copy.scores || []).map((score) => ({
        roundId: score.roundId,
        playerId: score.playerId,
        gross: parseOptionalNumber(score.gross),
        handicap: parseOptionalNumber(score.handicap),
        team: cleanName(score.team || ""),
        courseId: score.courseId || "",
        holeScores: Array.isArray(score.holeScores) ? score.holeScores.map(parseOptionalNumber) : [],
        submissionId: score.submissionId || "",
      })),
      scoreSubmissions: (copy.scoreSubmissions || []).map((item) => ({
        id: item.id || makeId("sub"),
        roundId: item.roundId,
        playerId: item.playerId,
        email: normalizeEmail(item.email || item.submittedBy || ""),
        courseId: item.courseId || "",
        holeScores: Array.isArray(item.holeScores) ? item.holeScores.map(parseOptionalNumber) : [],
        gross: parseOptionalNumber(item.gross) || 0,
        handicap: parseOptionalNumber(item.handicap) || 0,
        net: parseOptionalNumber(item.net) || 0,
        status: item.status || "pending",
        submittedAt: item.submittedAt || "",
        submittedBy: normalizeEmail(item.submittedBy || item.email || ""),
        reviewedAt: item.reviewedAt || "",
        reviewedBy: normalizeEmail(item.reviewedBy || ""),
        adminGross: parseOptionalNumber(item.adminGross ?? item.gross) || 0,
        adminHandicap: parseOptionalNumber(item.adminHandicap ?? item.handicap) || 0,
        adminNote: cleanName(item.adminNote || ""),
      })),
      auditLog: copy.auditLog || [],
      selectedRoundId: copy.selectedRoundId,
      selectedLeaderboardRoundId: copy.selectedLeaderboardRoundId,
      selectedLeaderboardMetric: copy.selectedLeaderboardMetric || "net",
      selectedPlayerRoundId: copy.selectedPlayerRoundId,
      selectedCourseId: copy.selectedCourseId,
      selectedTeeEventId: copy.selectedTeeEventId,
    };
  }

  function normalizeScorecards(scorecards) {
    const source = Array.isArray(scorecards) && scorecards.length ? scorecards : defaultScorecards();
    return source.map((course) => ({
      id: course.id || slug(course.name),
      name: cleanName(course.name || "Course"),
      holes: (course.holes || []).slice(0, 18).map((hole, index) => ({
        number: Number(hole.number) || index + 1,
        par: Number(hole.par) || 4,
      })),
    }));
  }

  function defaultScorecards() {
    return [
      { id: "boscobel", name: "Boscobel", holes: pars([4, 4, 3, 5, 4, 4, 3, 4, 5]) },
      { id: "walker", name: "Walker Course", holes: pars([4, 5, 4, 3, 4, 4, 5, 3, 4]) },
      { id: "bel-short", name: "The Bel Short", holes: pars([4, 4, 3, 4, 5, 3, 4, 4, 5]) },
      { id: "the-bel", name: "The Bel", holes: pars([4, 5, 4, 4, 3, 4, 5, 3, 4]) },
    ];
  }

  function pars(values) {
    return values.map((par, index) => ({ number: index + 1, par }));
  }

  function fallbackSeed() {
    return {
      leagueName: "Clemson Athletics Golf League",
      season: 2026,
      players: [],
      rounds: [],
      pointsRules: { individual: [] },
      teeTimes: [],
      courseScorecards: defaultScorecards(),
      scores: [],
      scoreSubmissions: [],
      auditLog: [],
    };
  }

  function renderInsights(standings) {
    const active = standings.filter((item) => item.rounds > 0);
    let insights = [];
    if (active.length) {
      const avgLeader = [...active].sort((a, b) => b.avgPoints - a.avgPoints)[0];
      insights = [
        { label: "Pending Review", value: state.scoreSubmissions.filter((item) => item.status === "pending").length, note: "submissions" },
        { label: "Points Per Round", value: displayName(avgLeader.name), note: `${formatNumber(avgLeader.avgPoints)} avg` },
        { label: "Roster Depth", value: state.players.length, note: "players" },
      ];
    } else {
      const handicapGroups = groupByHandicap();
      insights = [
        { label: "Roster Depth", value: state.players.length, note: "players seeded from workbook" },
        { label: "Most Common Hcp", value: handicapGroups[0]?.label || "--", note: `${handicapGroups[0]?.count || 0} players` },
        { label: "Scoring Rounds", value: state.rounds.length, note: "regular season plus playoffs" },
      ];
    }
    els.insightList.innerHTML = insights
      .map((item) => `<div class="insight-item"><div><strong>${escapeHtml(String(item.value))}</strong><span>${escapeHtml(item.label)}</span></div><span>${escapeHtml(item.note)}</span></div>`)
      .join("");
  }

  function renderUpcoming(events) {
    if (!events.length) {
      els.upcomingTeeTimes.innerHTML = `<div class="empty-state">No upcoming tee times</div>`;
      return;
    }
    els.upcomingTeeTimes.innerHTML = events
      .map((eventItem) => {
        const firstSlot = eventItem.slots[0]?.time || "";
        return `<div class="tee-preview-item"><div><strong>${escapeHtml(eventItem.course || eventItem.title)}</strong><span>${escapeHtml(formatLongDate(eventItem.date))}</span></div><span>${escapeHtml(firstSlot)}</span></div>`;
      })
      .join("");
  }

  function kpiCard(label, value, note) {
    return `<article class="kpi-card"><p class="eyebrow">${escapeHtml(label)}</p><strong>${escapeHtml(String(value))}</strong><span>${escapeHtml(note)}</span></article>`;
  }

  function summaryItem(value, label) {
    return `<div class="summary-item"><strong>${escapeHtml(String(value))}</strong><span>${escapeHtml(label)}</span></div>`;
  }

  function trendPill(value) {
    const className = value > 0 ? "" : value < 0 ? "down" : "flat";
    const label = value > 0 ? `+${formatNumber(value)}` : formatNumber(value);
    return `<span class="trend-pill ${className}">${label}</span>`;
  }

  function renderBarChart(container, data, labelFn, valueFn, suffix) {
    if (!data.length) {
      container.innerHTML = `<div class="empty-state">Standings will populate as scores are approved</div>`;
      return;
    }
    const max = Math.max(...data.map(valueFn), 1);
    const rows = data.map((item, index) => {
      const value = valueFn(item);
      const width = Math.max(4, (value / max) * 100);
      return `
        <g transform="translate(0 ${index * 32})">
          <text x="0" y="18" font-size="12" fill="#514b43">${escapeSvg(labelFn(item)).slice(0, 18)}</text>
          <rect x="130" y="4" width="250" height="18" rx="4" fill="#efe6d9"></rect>
          <rect x="130" y="4" width="${2.5 * width}" height="18" rx="4" fill="${index === 0 ? "#f56600" : "#2f6f4e"}"></rect>
          <text x="390" y="18" font-size="12" fill="#211f1b" font-weight="700">${escapeSvg(formatNumber(value))} ${escapeSvg(suffix)}</text>
        </g>
      `;
    });
    container.innerHTML = `<svg viewBox="0 0 480 ${Math.max(260, data.length * 32 + 12)}" role="img" aria-label="Leaderboard bar chart">${rows.join("")}</svg>`;
  }

  function renderLineChart(container, data, suffix) {
    const values = data.map((item) => item.value);
    const max = Math.max(...values, 1);
    const width = 520;
    const height = 250;
    const chartLeft = 34;
    const chartTop = 18;
    const chartWidth = width - 54;
    const chartHeight = height - 58;
    const points = data.map((item, index) => {
      const x = chartLeft + (index / Math.max(1, data.length - 1)) * chartWidth;
      const y = chartTop + chartHeight - (item.value / max) * chartHeight;
      return { ...item, x, y };
    });
    if (!values.some(Boolean)) {
      container.innerHTML = `<div class="empty-state">Round activity will appear here</div>`;
      return;
    }
    const path = points.map((point, index) => `${index ? "L" : "M"} ${point.x} ${point.y}`).join(" ");
    const circles = points.map((point) => `<circle cx="${point.x}" cy="${point.y}" r="4" fill="#f56600"><title>${escapeSvg(point.label)}: ${point.value} ${escapeSvg(suffix)}</title></circle>`);
    const labels = points
      .filter((_, index) => index % 2 === 0 || data.length < 10)
      .map((point) => `<text x="${point.x}" y="${height - 18}" text-anchor="middle" font-size="10" fill="#6f6a61">${escapeSvg(point.label)}</text>`);
    container.innerHTML = `
      <svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Round activity line chart">
        <line x1="${chartLeft}" y1="${chartTop + chartHeight}" x2="${chartLeft + chartWidth}" y2="${chartTop + chartHeight}" stroke="#ded8cc"></line>
        <line x1="${chartLeft}" y1="${chartTop}" x2="${chartLeft}" y2="${chartTop + chartHeight}" stroke="#ded8cc"></line>
        <path d="${path}" fill="none" stroke="#2f6f4e" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"></path>
        ${circles.join("")}
        ${labels.join("")}
      </svg>
    `;
  }

  function bestNetResult() {
    const all = state.rounds.flatMap((round) => calculateRoundResults(round.id).entries);
    return all.sort((a, b) => b.net - a.net)[0] || null;
  }

  function groupByHandicap() {
    const buckets = new Map();
    state.players.forEach((player) => {
      const key = String(player.startingHandicap);
      buckets.set(key, (buckets.get(key) || 0) + 1);
    });
    return Array.from(buckets, ([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count || Number(a.label) - Number(b.label));
  }

  function upcomingEvents(limit) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return state.teeTimes
      .filter((item) => item.date && new Date(`${item.date}T00:00:00`) >= today)
      .sort((a, b) => String(a.date).localeCompare(String(b.date)))
      .slice(0, limit);
  }

  function spreadsheetXml(worksheets) {
    return `<?xml version="1.0"?><?mso-application progid="Excel.Sheet"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">${worksheets.join("")}</Workbook>`;
  }

  function worksheetXml(name, rows) {
    return `<Worksheet ss:Name="${xml(name.slice(0, 31))}"><Table>${rows.map((row) => `<Row>${row.map(cellXml).join("")}</Row>`).join("")}</Table></Worksheet>`;
  }

  function cellXml(value) {
    const type = Number.isFinite(Number(value)) && value !== "" && value !== null ? "Number" : "String";
    return `<Cell><Data ss:Type="${type}">${xml(value ?? "")}</Data></Cell>`;
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  function parseOptionalNumber(value) {
    if (value === "" || value === null || value === undefined) return null;
    const number = Number(value);
    return Number.isFinite(number) ? number : null;
  }

  function nearlyEqual(a, b) {
    return Math.abs(Number(a) - Number(b)) < 0.0001;
  }

  function average(values) {
    const valid = values.filter((value) => Number.isFinite(value));
    if (!valid.length) return 0;
    return valid.reduce((sum, value) => sum + value, 0) / valid.length;
  }

  function slug(value) {
    return cleanName(value).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  }

  function uniqueId(base, existing) {
    let id = base || "item";
    let suffix = 2;
    while (existing.includes(id)) {
      id = `${base}-${suffix}`;
      suffix += 1;
    }
    return id;
  }

  function makeId(prefix) {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  }

  function cleanName(value) {
    return String(value || "").trim().replace(/\s+/g, " ");
  }

  function normalizeEmail(value) {
    return cleanName(value).toLowerCase();
  }

  function parseEmailList(value) {
    return uniqueEmails(String(value || "").split(/[\s,;]+/));
  }

  function uniqueEmails(values) {
    return Array.from(new Set(values.map(normalizeEmail).filter(Boolean)));
  }

  function displayName(value) {
    return cleanName(value)
      .toLowerCase()
      .replace(/\b([a-z])/g, (match) => match.toUpperCase())
      .replace(/\bVon\b/g, "von");
  }

  function titleCase(value) {
    return displayName(value);
  }

  function formatNumber(value) {
    if (!Number.isFinite(Number(value))) return "--";
    return Number(value).toLocaleString(undefined, { maximumFractionDigits: 1 });
  }

  function formatShortDate(value) {
    if (!value) return "TBD";
    return new Date(`${value}T00:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric" });
  }

  function formatLongDate(value) {
    if (!value) return "Date TBD";
    return new Date(`${value}T00:00:00`).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
  }

  function formatDateTime(value) {
    if (!value) return "";
    return new Date(value).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  }

  function formatInputDate(value) {
    if (!value) return "New Event";
    return new Date(`${value}T00:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric" });
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function escapeAttr(value) {
    return escapeHtml(value ?? "");
  }

  function escapeSvg(value) {
    return escapeHtml(value);
  }

  function xml(value) {
    return escapeHtml(value);
  }

  function showToast(message) {
    els.toast.textContent = message;
    els.toast.classList.add("is-visible");
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => els.toast.classList.remove("is-visible"), 2200);
  }
})();
