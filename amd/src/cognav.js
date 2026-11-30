// This file is part of Moodle - http://moodle.org/
//
// Moodle is free software: you can redistribute it and/or modify
// it under the terms of the GNU General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// Moodle is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU General Public License for more details.
//
// You should have received a copy of the GNU General Public License
// along with Moodle.  If not, see <http://www.gnu.org/licenses/>.

/**
 * Cog navigation popover for the Simple course format.
 *
 * Replaces Moodle's secondary navigation bar with a fixed cog button
 * that opens a tile-grid popover. Loaded on ALL course pages so the
 * cog is available everywhere (course view, participants, grades, etc.).
 *
 * @module     format_simple/cognav
 * @copyright  2025 South African Theological Seminary <ict@sats.ac.za>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

define(['core/ajax', 'core/str', 'core/templates', 'core_filters/events'], function(Ajax, Str, Templates, FilterEvents) {
    'use strict';

    /** @type {boolean} Whether the cog has already been initialised. */
    var initialised = false;

    /** @type {HTMLElement|null} The modal backdrop element. */
    var modalBackdrop = null;

    /** @type {HTMLElement|null} The modal panel element. */
    var modalPanel = null;

    /** @type {HTMLElement|null} The button that triggered the modal. */
    var modalTrigger = null;

    /** @type {Object} Pre-loaded language strings. */
    var langStrings = {};

    /** @type {string} Current theme preference: light, dark, or auto. */
    var darkTheme = 'light';

    /** @type {string} Auto mode dark start time, HH:MM. */
    var darkStart = '19:00';

    /** @type {string} Auto mode dark end time, HH:MM. */
    var darkEnd = '07:00';

    /** @type {number|null} Interval id for re-checking auto mode. */
    var autoCheckTimer = null;

    /**
     * Icon map for secondary nav items.
     *
     * Keys are matched against the nav item's data-key attribute or
     * lowercased text content.
     *
     * Moodle ships Font Awesome Free. A value naming two icons is a Font
     * Awesome Pro icon, used where the site supplies it, followed by the free
     * icon that stands in for it everywhere else.
     *
     * @type {Object<string, string>}
     */
    var COG_ICON_MAP = {
        'coursehome': 'fa-book',
        'course': 'fa-book',
        'settings': 'fa-sliders',
        'editsettings': 'fa-sliders',
        'participants': 'fa-users',
        'grades': 'fa-chart-bar',
        'reports': 'fa-chart-line',
        'competencies': 'fa-trophy',
        'badges': 'fa-certificate',
        'contentbank': 'fa-cubes',
        'content bank': 'fa-cubes',
        'coursereuse': 'fa-recycle',
        'course reuse': 'fa-recycle',
        'reuse': 'fa-recycle',
        'backup': 'fa-download',
        'restore': 'fa-upload',
        'questionbank': 'fa-circle-question',
        'question bank': 'fa-circle-question',
        'questions': 'fa-circle-question',
        'recyclebin': 'fa-trash',
        'import': 'fa-sign-in',
        'copy': 'fa-copy',
        'reset': 'fa-refresh',
        'filter': 'fa-filter',
        'filters': 'fa-filter',
        'activities': 'fa-person-walking',
        'penalties': 'fa-stopwatch',
        'gradepenalties': 'fa-stopwatch',
        'accessibility': 'fa-universal-access',
        'accessibilitytoolkit': 'fa-universal-access',
        'enrolment': 'fa-user-plus',
        'enrolments': 'fa-user-plus',
        'permissions': 'fa-shield',
        'roles': 'fa-id-badge',
        'calendar': 'fa-calendar',
        'outcomes': 'fa-bullseye',
        'logs': 'fa-list-alt',
        'livelog': 'fa-list-alt',
        'completion': 'fa-check-circle',
        'groups': 'fa-layer-group',
        'scales': 'fa-balance-scale',
        'letters': 'fa-font',
        'gradeletters': 'fa-font',
        'search': 'fa-search',
        'publish': 'fa-globe',
        'wiki': 'fa-file-text',
        'forum': 'fa-comments',
        'assignment': 'fa-pencil',
        'quiz': 'fa-pencil-square',
        'download': 'fa-download',
        'upload': 'fa-upload',
        'url': 'fa-link',
        'dashboard': 'fa-link',
        'usage': 'fa-chart-area',
        'statistics': 'fa-chart-area',
        'reminder': 'fa-user-clock',
        'reminders': 'fa-user-clock',
        'lti': 'fa-external-link-alt',
        'external tool': 'fa-external-link-alt',
        'recycle bin': 'fa-trash',
        'unified grader': 'img:/local/unifiedgrader/pix/icon.png',
        'smart grader': 'fa-wand-sparkles',
        'qtype_smartgrader': 'fa-wand-sparkles',
        'friction radar': 'fa-radar fa-satellite-dish',
        'teach assist': 'fa-robot-astromech fa-robot',
        'local_teachassist': 'fa-robot-astromech fa-robot',
        'coifish insights': 'fa-magnifying-glass-chart',
        'gradereport_coifish_insights': 'fa-magnifying-glass-chart',
        'submission': 'fa-list-alt',
        'submissions': 'fa-list-alt',
        'override': 'fa-redo-alt',
        'overrides': 'fa-redo-alt',
        'freeze': 'fa-ban',
        'syllabus': 'fa-info-circle',
        'advanced grading': 'fa-arrow-progress fa-bars-progress',
        'advgrading': 'fa-arrow-progress fa-bars-progress',
        'manage threads': 'fa-reel fa-tape',
        't track unread posts': 'fa-bookmark-slash fa-eye-slash', // Matches either apostrophe in "Don't".
        'track unread posts': 'fa-bookmark',
        // Broad words, kept last so that a more specific match above wins.
        'subscriptions': 'fa-square-rss',
        'forumsubscriptions': 'fa-square-rss',
        'export': 'fa-up-from-dotted-line fa-arrow-up-from-bracket'
    };

    /** @type {string} Default icon when no match is found. */
    var COG_ICON_DEFAULT = 'fa-ellipsis-h';

    /**
     * Pick the first icon in a list that the page's stylesheets define. The
     * last one is taken on trust, as it is always an icon Moodle ships.
     *
     * @param {string} icons Space-separated Font Awesome classes, or an img: path.
     * @return {string} A single icon.
     */
    var firstAvailableIcon = function(icons) {
        var names = icons.split(' ');
        while (names.length > 1) {
            var probe = document.createElement('i');
            probe.className = 'fa ' + names[0];
            probe.hidden = true;
            document.body.appendChild(probe);
            var content = window.getComputedStyle(probe, '::before').content;
            probe.remove();
            // Anything but a quoted, non-empty string means there is no such glyph.
            if (/^"[^"]+"$/.test(content)) {
                break;
            }
            names.shift();
        }
        return names[0];
    };

    /**
     * Resolve a Font Awesome icon class for a nav item.
     *
     * @param {string} key The data-key attribute value.
     * @param {string} text The visible text label.
     * @return {string} A Font Awesome icon class (e.g. "fa-users").
     */
    var resolveIcon = function(key, text) {
        if (key && COG_ICON_MAP[key.toLowerCase()]) {
            return firstAvailableIcon(COG_ICON_MAP[key.toLowerCase()]);
        }
        var lowerText = (text || '').toLowerCase();
        var keys = Object.keys(COG_ICON_MAP);
        for (var i = 0; i < keys.length; i++) {
            if (lowerText.indexOf(keys[i]) !== -1) {
                return firstAvailableIcon(COG_ICON_MAP[keys[i]]);
            }
        }
        return COG_ICON_DEFAULT;
    };

    /**
     * Extract navigation items from the secondary navigation DOM.
     *
     * @param {HTMLElement} secnav The .secondary-navigation element.
     * @return {Array<{text: string, url: string, active: boolean, icon: string}>}
     */
    var extractNavItems = function(secnav) {
        var items = [];
        var seen = new Set();

        // Primary visible nav links.
        var navLinks = secnav.querySelectorAll('ul.nav > li.nav-item > a.nav-link');
        navLinks.forEach(function(link) {
            if (link.classList.contains('dropdown-toggle')) {
                return;
            }
            var url = link.getAttribute('href');
            if (!url || url === '#' || seen.has(url)) {
                return;
            }
            seen.add(url);
            var li = link.closest('li');
            var key = li ? li.getAttribute('data-key') : '';
            items.push({
                text: (link.getAttribute('data-text') || link.textContent || '').trim(),
                url: url,
                active: link.classList.contains('active'),
                icon: resolveIcon(key, (link.getAttribute('data-text') || link.textContent || '').trim())
            });
        });

        // Items inside dropdown sub-menus.
        var dropdownItems = secnav.querySelectorAll('li.nav-item.dropdown .dropdown-menu .dropdown-item');
        dropdownItems.forEach(function(link) {
            var url = link.getAttribute('href');
            if (!url || url === '#' || seen.has(url)) {
                return;
            }
            seen.add(url);
            items.push({
                text: (link.textContent || '').trim(),
                url: url,
                active: link.classList.contains('active'),
                icon: resolveIcon('', (link.textContent || '').trim())
            });
        });

        // Items hidden in the moremenu overflow dropdown.
        var moreItems = secnav.querySelectorAll('[data-region="moredropdown"] .dropdown-item');
        moreItems.forEach(function(link) {
            var url = link.getAttribute('href');
            if (!url || url === '#' || seen.has(url)) {
                return;
            }
            seen.add(url);
            items.push({
                text: (link.textContent || '').trim(),
                url: url,
                active: link.classList.contains('active'),
                icon: resolveIcon('', (link.textContent || '').trim())
            });
        });

        return items;
    };

    /**
     * Build and inject the home button.
     *
     * @param {HTMLElement} container The cog container to append the home button to.
     * @param {string} courseUrl The course home URL.
     */
    /**
     * Check whether we are on the course main page.
     *
     * @param {string} courseUrl The course view URL.
     * @return {boolean}
     */
    var isOnCourseMainPage = function(courseUrl) {
        var viewUrl = new URL(courseUrl, window.location.origin);
        return window.location.pathname === viewUrl.pathname
            && window.location.search === viewUrl.search;
    };

    // ---------------------------------------------------------------
    // Dark mode
    // ---------------------------------------------------------------

    /**
     * Convert an HH:MM string to minutes since midnight.
     *
     * @param {string} time An HH:MM time string.
     * @return {number} Minutes since midnight.
     */
    var timeToMinutes = function(time) {
        var parts = (time || '0:0').split(':');
        return (parseInt(parts[0], 10) || 0) * 60 + (parseInt(parts[1], 10) || 0);
    };

    /**
     * Resolve the current theme preference (light/dark/auto) to an
     * effective light/dark value, using the local clock for auto mode.
     *
     * @return {string} Either 'light' or 'dark'.
     */
    var resolveTheme = function() {
        if (darkTheme !== 'auto') {
            return darkTheme;
        }

        var now = new Date();
        var mins = now.getHours() * 60 + now.getMinutes();
        var start = timeToMinutes(darkStart);
        var end = timeToMinutes(darkEnd);

        // Ranges that cross midnight (e.g. 19:00-07:00) wrap around.
        var isDark = start < end ? (mins >= start && mins < end) : (mins >= start || mins < end);
        return isDark ? 'dark' : 'light';
    };

    /**
     * Resolve the Font Awesome icon for the current theme preference.
     *
     * @return {string} An icon class such as 'fa-adjust'.
     */
    var resolveThemeIcon = function() {
        if (darkTheme === 'auto') {
            return 'fa-adjust';
        }
        return darkTheme === 'dark' ? 'fa-moon-o' : 'fa-sun-o';
    };

    /**
     * Refresh the toggle button's icon to match the current theme preference.
     */
    var updateToggleIcon = function() {
        var btn = document.querySelector('.simple-darkmode-btn');
        var icon = btn ? btn.querySelector('i') : null;
        if (icon) {
            icon.className = 'fa ' + resolveThemeIcon();
        }
    };

    /**
     * Keep the mod_syllabus activity's own dark mode toggle in sync with
     * this format's dark mode. mod_syllabus can load into the course's
     * left-hand tabs/sidebar and has a completely separate dark mode
     * preference of its own (mod_syllabus/amd/src/darkmode.js), so without
     * this it stays on whatever it was last manually set to regardless of
     * what this format switches to.
     *
     * There is no public API to set that state directly. Its toggle button
     * (.mod-syllabus-darkmode-toggle, possibly several — the inline view,
     * a modal, and the floating sidebar can each have their own) flips its
     * own container's dark class, updates its own icon, and writes its own
     * localStorage key when clicked; simulating a click is the only way to
     * flip an already-rendered panel without reimplementing that internal
     * logic ourselves and risking it drifting out of sync with a future
     * mod_syllabus release. A panel that has not been created yet this page
     * load (its tab has never been opened) has no button to click, but it
     * reads that same localStorage key the moment it *is* created, so
     * writing the key directly covers that case too.
     *
     * @param {boolean} wantDark Whether mod_syllabus should be in dark mode.
     */
    var syncSyllabusDarkMode = function(wantDark) {
        var key = 'mod_syllabus_darkmode';
        try {
            if ((localStorage.getItem(key) === 'true') === wantDark) {
                return;
            }
            var buttons = document.querySelectorAll('.mod-syllabus-darkmode-toggle');
            if (buttons.length) {
                buttons.forEach(function(btn) {
                    btn.click();
                });
            } else {
                localStorage.setItem(key, wantDark ? 'true' : 'false');
            }
        } catch (e) {
            // Storage unavailable (private browsing, etc) — nothing more we can do.
        }
    };

    // ---------------------------------------------------------------
    // TinyMCE editing canvas
    // ---------------------------------------------------------------

    /**
     * Id given to the stylesheet injected into each editor document, so it
     * can be found again to avoid duplicating it and to remove it on the way
     * back to light mode.
     */
    var TINY_STYLE_ID = 'format-simple-dark-content';

    /**
     * Overrides for the editor's own document. The explicit body rule is what
     * actually paints the canvas — it outranks the editor stylesheet's bare
     * `body` rule. The custom properties are redefined alongside it so that
     * content reading them (tables, callouts, whatever the editor plugins
     * render) follows too, rather than each needing its own entry. The link
     * colour is set outright because the editor stylesheet hardcodes it.
     */
    var TINY_DARK_CSS = ':root{--bs-body-bg:#182234;--bs-body-color:#e8eaf0;}' +
        'body.mce-content-body{background-color:#182234;color:#e8eaf0;}' +
        'body.mce-content-body a{color:#5b9bf5;}';

    /**
     * Observer watching for editors that appear after the first pass.
     */
    var tinyObserver = null;

    /**
     * Paint (or unpaint) one editor iframe.
     *
     * @param {HTMLIFrameElement} frame The editor's iframe.
     * @param {boolean} wantDark Whether the canvas should be dark.
     */
    var paintTinyFrame = function(frame, wantDark) {
        var doc;
        try {
            doc = frame.contentDocument;
        } catch (e) {
            // Not same-origin, or torn down mid-pass.
            return;
        }
        if (!doc || !doc.head) {
            // TinyMCE has created the iframe but not finished writing into it.
            frame.addEventListener('load', function() {
                paintTinyFrame(frame, resolveTheme() === 'dark');
            }, {once: true});
            return;
        }

        var existing = doc.getElementById(TINY_STYLE_ID);
        if (!wantDark) {
            if (existing) {
                existing.remove();
            }
            return;
        }
        if (existing) {
            return;
        }

        var style = doc.createElement('style');
        style.id = TINY_STYLE_ID;
        style.textContent = TINY_DARK_CSS;
        doc.head.appendChild(style);
    };

    /**
     * Overrides for the source-code dialog's CodeMirror instance.
     *
     * A filter rather than a palette, which is the opposite of the choice
     * made for the editing canvas above — and for the opposite reason. There
     * are no images in a code editor, so inversion has nothing to spoil,
     * while CodeMirror's syntax colours come from generated class names that
     * cannot be targeted reliably from outside. Recolouring the surface alone
     * would leave keywords and strings at their light-theme values, several
     * of which are far too dark to read once the background flips.
     * hue-rotate keeps those tokens near their original hues instead of
     * shifting every colour to its complement.
     *
     * The explicit background-color and color underneath the filter are what
     * make that deterministic, and they are not redundant. `color` inherits
     * straight through a shadow boundary, so the dialog's own light text
     * colour reaches CodeMirror's plain text and — over CodeMirror's light
     * surface — renders it invisible. Restating both here means the pane is
     * inverted from a known light starting point rather than from whatever
     * it happened to inherit. It also fails safe: should the filter ever not
     * apply, what is left is dark text on white, which is legible, rather
     * than light text on white, which is not.
     */
    var TINY_CODE_DARK_CSS = '.modal-codemirror-container{border-color:#2a3346;}' +
        '.cm-editor{background-color:#ffffff;color:#222f3e;filter:invert(1) hue-rotate(180deg);}';

    /**
     * Paint (or unpaint) the source-code dialog's CodeMirror instance.
     *
     * tiny_html mounts CodeMirror inside a shadow root, explicitly so that
     * outside styles cannot reach it (see the comment in its plugin.js), so
     * styles.css cannot touch this no matter how it is written. The root is
     * mode: "open" though, so JavaScript can still reach in and add a
     * stylesheet the same way it does for the editor iframe.
     *
     * @param {boolean} wantDark Whether the code area should be dark.
     */
    var applyTinyCodeTheme = function(wantDark) {
        var containers = document.querySelectorAll('[id$="_codeMirrorContainer"]');
        Array.prototype.forEach.call(containers, function(container) {
            var root = container.shadowRoot;
            if (!root) {
                return;
            }

            var existing = root.getElementById(TINY_STYLE_ID);
            if (!wantDark) {
                if (existing) {
                    existing.remove();
                }
                return;
            }
            if (existing) {
                return;
            }

            var style = document.createElement('style');
            style.id = TINY_STYLE_ID;
            style.textContent = TINY_CODE_DARK_CSS;
            root.appendChild(style);
        });
    };

    /**
     * Paint (or unpaint) every TinyMCE editing canvas on the page.
     *
     * The canvas is an iframe, and the stylesheet TinyMCE loads into it is
     * Moodle's editor bundle — editor plugins' editor_styles.css plus the
     * theme's editor_sheets — which a course format cannot contribute to.
     * So styles.css genuinely cannot reach it, and injecting a stylesheet
     * into the editor's own document is the only route in. That also keeps
     * the change conditional: the iframe has no dark-mode signal of its own,
     * so anything delivered statically would apply in light mode too.
     *
     * Driven off the DOM rather than TinyMCE's own API on purpose. Moodle
     * loads TinyMCE as a module and resolves it as window.tinyMCE, so keying
     * on the conventional window.tinymce finds nothing and fails silently —
     * which is exactly how the first attempt at this went wrong. The iframes
     * are same-origin (TinyMCE builds them from srcdoc), so reaching their
     * documents directly sidesteps the question of what the global is called
     * and works whichever way an editor was created.
     *
     * Deliberately not a filter: inverting the iframe would flip pasted
     * images and diagrams into negatives, which matters in an editor.
     *
     * @param {boolean} wantDark Whether the canvas should be dark.
     */
    var applyTinyContentTheme = function(wantDark) {
        var frames = document.querySelectorAll('iframe.tox-edit-area__iframe');
        Array.prototype.forEach.call(frames, function(frame) {
            paintTinyFrame(frame, wantDark);
        });

        applyTinyCodeTheme(wantDark);
    };

    /**
     * Catch editors created after the theme was last applied.
     *
     * This module runs well before the editor does, so the single
     * applyTheme() call on page load usually finds no iframes at all, and
     * nothing would call back later: the auto-mode interval is the only
     * repeat caller of applyTheme, and it only runs when the preference is
     * literally 'auto'. On a plain dark-mode page load the canvas would
     * otherwise stay light indefinitely.
     */
    var watchTinyEditors = function() {
        if (tinyObserver || typeof MutationObserver !== 'function') {
            return;
        }

        var pending = null;
        tinyObserver = new MutationObserver(function() {
            // Editors arrive in bursts as TinyMCE builds them; coalesce.
            if (pending) {
                return;
            }
            pending = setTimeout(function() {
                pending = null;
                applyTinyContentTheme(resolveTheme() === 'dark');
            }, 150);
        });

        tinyObserver.observe(document.body, {childList: true, subtree: true});
    };
    /**
     * Apply the resolved theme to the page.
     *
     * On page load, or when the resolved theme has not actually changed, this is instant.
     * Otherwise — a manual toggle, a schedule edit, or auto mode crossing its scheduled
     * boundary — the switch is handed to the View Transitions API where supported, which
     * captures the page before and after the attribute change and cross-dissolves those two
     * real snapshots directly into one another. That gives a genuine fade from the old colours
     * to the new ones with no flat, detail-free frame in between — unlike a solid overlay,
     * which necessarily sits at full, single-colour opacity for a moment and reads as a flash
     * to black or white rather than a fade. Browsers without support just apply the change
     * immediately, same as an unanimated call.
     *
     * @param {boolean} [animate] Whether to crossfade the change. Defaults to false.
     * @param {number} [durationMs] Crossfade duration in milliseconds. Defaults to the
     *                              stylesheet's own 1000ms (see styles.css). Used to give the
     *                              unattended auto-mode switch a slower, easier-to-notice fade
     *                              than a manual toggle click.
     */
    var applyTheme = function(animate, durationMs) {
        var next = resolveTheme();
        var current = document.body.getAttribute('data-simple-theme');

        syncSyllabusDarkMode(next === 'dark');
        applyTinyContentTheme(next === 'dark');
        watchTinyEditors();

        if (next === current) {
            return;
        }

        var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        var swap = function() {
            document.body.setAttribute('data-simple-theme', next);
            updateToggleIcon();
        };

        if (!animate || !current || reduceMotion || typeof document.startViewTransition !== 'function') {
            swap();
            return;
        }

        var root = document.documentElement;
        if (durationMs) {
            root.style.setProperty('--simple-theme-transition-duration', durationMs + 'ms');
        }
        document.startViewTransition(swap).finished.finally(function() {
            root.style.removeProperty('--simple-theme-transition-duration');
        }).catch(function() {
            // The transition can reject if interrupted by another one; nothing further to do.
        });
    };

    /**
     * (Re)start the interval that keeps auto mode in sync with the clock
     * while the page stays open across the switch time. Given a slower,
     * three-second fade — rather than the 1000ms manual-toggle default — since
     * nobody is watching for it the way a person clicking the toggle is; a
     * slower change is easier to notice and less jarring for whoever is
     * reading when the scheduled boundary happens to pass.
     */
    var startAutoCheckTimer = function() {
        if (autoCheckTimer) {
            clearInterval(autoCheckTimer);
            autoCheckTimer = null;
        }
        if (darkTheme === 'auto') {
            autoCheckTimer = setInterval(function() {
                applyTheme(true, 3000);
            }, 60000);
        }
    };

    /**
     * Persist the current theme preference to the user's Moodle profile.
     */
    var saveThemePreference = function() {
        Ajax.call([{
            methodname: 'format_simple_set_theme_preference',
            args: {theme: darkTheme, start: darkStart, end: darkEnd}
        }]);
    };

    /**
     * Wire up the dark mode toggle button and its options popover.
     *
     * @param {HTMLElement} container The cog container holding the dark mode controls.
     */
    var setupDarkModeToggle = function(container) {
        var btn = container.querySelector('.simple-darkmode-btn');
        var popover = container.querySelector('.simple-darkmode-popover');
        if (!btn || !popover) {
            return;
        }

        btn.addEventListener('click', function(e) {
            e.stopPropagation();
            var open = popover.classList.toggle('is-open');
            btn.setAttribute('aria-expanded', open);
        });

        document.addEventListener('click', function(e) {
            if (!container.contains(e.target)) {
                popover.classList.remove('is-open');
                btn.setAttribute('aria-expanded', 'false');
            }
        });

        document.addEventListener('keydown', function(e) {
            if (e.key === 'Escape' && popover.classList.contains('is-open')) {
                popover.classList.remove('is-open');
                btn.setAttribute('aria-expanded', 'false');
                btn.focus();
            }
        });

        var schedule = popover.querySelector('.simple-darkmode-schedule');
        var options = popover.querySelectorAll('.simple-darkmode-option');
        options.forEach(function(opt) {
            opt.addEventListener('click', function() {
                darkTheme = opt.dataset.theme;

                options.forEach(function(other) {
                    var isActive = (other === opt);
                    other.classList.toggle('is-active', isActive);
                    other.setAttribute('aria-checked', isActive);
                });
                if (schedule) {
                    schedule.hidden = (darkTheme !== 'auto');
                }

                applyTheme(true);
                startAutoCheckTimer();
                saveThemePreference();
            });
        });

        var startInput = popover.querySelector('.simple-darkmode-start');
        var endInput = popover.querySelector('.simple-darkmode-end');
        var onScheduleChange = function() {
            if (startInput && startInput.value) {
                darkStart = startInput.value;
            }
            if (endInput && endInput.value) {
                darkEnd = endInput.value;
            }
            applyTheme(true);
            saveThemePreference();
        };
        if (startInput) {
            startInput.addEventListener('change', onScheduleChange);
        }
        if (endInput) {
            endInput.addEventListener('change', onScheduleChange);
        }
    };

    // ---------------------------------------------------------------
    // Section 0 Modal Overlay
    // ---------------------------------------------------------------

    /**
     * Create the modal DOM structure (once) using a Mustache template.
     *
     * @return {Promise} Resolved when the modal DOM is ready.
     */
    var createModalDom = function() {
        if (modalBackdrop) {
            return Promise.resolve();
        }

        return Templates.render('format_simple/local/modal', {
            courseinfo: langStrings.courseinfo,
            closelabel: langStrings.close
        }).then(function(html) {
            var temp = document.createElement('div');
            temp.innerHTML = html;

            modalBackdrop = temp.querySelector('.simple-s0-modal-backdrop');
            modalPanel = temp.querySelector('.simple-s0-modal');

            document.body.appendChild(modalBackdrop);
            document.body.appendChild(modalPanel);

            var closeBtn = modalPanel.querySelector('.simple-s0-modal-close');
            if (closeBtn) {
                closeBtn.addEventListener('click', closeSection0Modal);
            }

            // Close on backdrop click.
            modalBackdrop.addEventListener('click', closeSection0Modal);

            // Close on Escape.
            document.addEventListener('keydown', function(e) {
                if (e.key === 'Escape' && modalPanel.classList.contains('is-open')) {
                    closeSection0Modal();
                }
            });

            return;
        });
    };

    /**
     * Hide activity cards inside a container when a module has injected inline content.
     *
     * @param {HTMLElement} container The container to scan for cmitems.
     */
    var hideInlineContentCards = function(container) {
        var cmitems = container.querySelectorAll('[data-for="cmitem"]');
        cmitems.forEach(function(cmitem) {
            var card = cmitem.querySelector('.simple-cm-card');
            if (!card) {
                return;
            }
            var children = cmitem.children;
            for (var i = 0; i < children.length; i++) {
                var child = children[i];
                if (child === card || child.classList.contains('simple-cm-edit')) {
                    continue;
                }
                card.style.display = 'none';
                return;
            }
        });
    };

    /**
     * Open the section 0 modal overlay.
     *
     * On the course view page, section 0 is rendered as a normal (hidden)
     * section in the page so Moodle's JS fully initialises its content.
     * On first open we physically move that live DOM element into the
     * modal, preserving all event listeners, menus, and widget state.
     *
     * On non-course-view pages we fall back to an AJAX fetch.
     *
     * @param {number} courseId The course ID.
     */
    var openSection0Modal = function(courseId) {
        var body;

        createModalDom().then(function() {
            body = modalPanel.querySelector('.simple-s0-modal-body');

            // If we already populated the body, just re-show.
            if (body.dataset.populated) {
                showModal();
                return undefined;
            }

            // Look for the live section 0 element in the page (rendered as a
            // regular hidden section by the course format output class).
            var section0 = document.getElementById('simple-section-0');
            if (section0) {
                // Move the live DOM node — preserves all JS bindings.
                section0.removeAttribute('hidden');
                section0.classList.add('is-active');
                body.appendChild(section0);
                body.dataset.populated = '1';
                hideInlineContentCards(body);
                showModal();
                return undefined;
            }

            // Fetch via AJAX on non-course-view pages.
            return Templates.render('format_simple/local/modal_loading', {
                loadingtext: langStrings.loading
            });
        }).then(function(html) {
            if (!html) {
                return undefined;
            }
            body.innerHTML = html;
            showModal();

            return Ajax.call([{
                methodname: 'format_simple_get_section0_content',
                args: {courseid: courseId}
            }])[0];
        }).then(function(response) {
            if (!response) {
                return undefined;
            }
            body.innerHTML = response.html;
            body.dataset.populated = '1';
            hideInlineContentCards(body);
            return undefined;
        }).catch(function() {
            return Templates.render('format_simple/local/modal_error', {
                message: langStrings.failedtoload
            });
        }).then(function(html) {
            if (html) {
                body.innerHTML = html;
            }
            return undefined;
        }).catch(function() {
            // Final catch — modal operation failed silently.
        });
    };

    /**
     * Show the modal with animation.
     */
    var showModal = function() {
        document.body.style.overflow = 'hidden';
        modalBackdrop.style.display = 'block';
        modalPanel.style.display = 'flex';
        modalBackdrop.setAttribute('aria-hidden', 'false');

        // Force reflow before adding the animation class.
        void modalPanel.offsetHeight;

        modalBackdrop.classList.add('is-open');
        modalPanel.classList.add('is-open');

        // Focus the close button.
        var closeBtn = modalPanel.querySelector('.simple-s0-modal-close');
        if (closeBtn) {
            closeBtn.focus();
        }
    };

    /**
     * Close the section 0 modal with animation.
     */
    var closeSection0Modal = function() {
        if (!modalPanel) {
            return;
        }

        modalBackdrop.classList.remove('is-open');
        modalPanel.classList.remove('is-open');

        var onEnd = function() {
            modalPanel.removeEventListener('transitionend', onEnd);
            modalBackdrop.style.display = 'none';
            modalPanel.style.display = 'none';
            modalBackdrop.setAttribute('aria-hidden', 'true');
            document.body.style.overflow = '';

            if (modalTrigger) {
                modalTrigger.focus();
                modalTrigger = null;
            }
        };

        modalPanel.addEventListener('transitionend', onEnd);
    };

    // ---------------------------------------------------------------
    // Forum back-link
    // ---------------------------------------------------------------

    /**
     * Make the forum's name on a discussion page a link back to its list of discussions.
     *
     * Inside a discussion the only way back to the list is the breadcrumb, which this format
     * hides. The breadcrumb still names the forum and links to its list, so it is used to find
     * the heading that shows the same name, whichever theme placed it. Nothing changes when no
     * heading matches.
     */
    var linkForumTitle = function() {
        var bodyid = document.body.id;
        if (bodyid !== 'page-mod-forum-discuss' && bodyid !== 'page-mod-forum-post') {
            return;
        }
        var cmid = document.body.className.match(/\bcmid-(\d+)\b/);
        if (!cmid) {
            return;
        }

        var crumb = document.querySelector('#page-navbar a[href$="/mod/forum/view.php?id=' + cmid[1] + '"]');
        if (!crumb) {
            return;
        }
        var forumname = crumb.textContent.trim();

        var heading = Array.prototype.find.call(document.querySelectorAll('h1, h2'), function(h) {
            return h.textContent.trim() === forumname && !h.querySelector('a') && !h.closest('nav');
        });
        if (!heading) {
            return;
        }

        var link = document.createElement('a');
        link.className = 'simple-forum-backlink';
        link.href = crumb.href;
        while (heading.firstChild) {
            link.appendChild(heading.firstChild);
        }
        heading.appendChild(link);

        Str.get_strings([
            {key: 'backtoforumindex', component: 'format_simple', param: forumname},
            {key: 'returntoforumindex', component: 'format_simple'},
        ]).then(function(strings) {
            link.setAttribute('aria-label', strings[0]);
            link.setAttribute('title', strings[1]);
            link.setAttribute('data-bs-toggle', 'tooltip');
            // Beside the arrow, where it covers nothing; below, it would cover the discussion title.
            link.setAttribute('data-bs-placement', 'right');
            // Boost turns tooltip markup into a styled tooltip when told the content changed.
            FilterEvents.notifyFilterContentUpdated([heading]);
            return;
        }).catch(function() {
            // The heading text remains the link's name.
        });
    };

    // ---------------------------------------------------------------
    // Drawer tooltips
    // ---------------------------------------------------------------

    /**
     * Keep drawer button tooltips from covering the drawer's own buttons.
     *
     * The blocks drawer's open button and its close button sit in the same corner, so a tooltip
     * left up on one hides the other. Boost means to prevent this: it marks a button with
     * data-restore-tooltip-on-blur while its tooltip should stay away. But it disables the
     * tooltip by checking the Bootstrap 4 attribute data-original-title, which Bootstrap 5 no
     * longer sets, so the tooltip still shows. This does both jobs through Bootstrap's own
     * events, without depending on where each Moodle version keeps Bootstrap:
     * - a clicked button's tooltip, already up from the hover, is sent the events it hides on;
     * - a tooltip Boost has marked to stay away, which shows when Boost moves focus to the
     *   other button once the drawer opens or closes, is kept invisible and put away as soon as
     *   it has shown. Refusing it outright would leave Boost's pending-JS check waiting for a
     *   "shown" event that never comes.
     */
    var dismissDrawerTooltips = function() {
        // Bootstrap 5 listens on the button itself, and for mouseout rather than mouseleave. The
        // events must not bubble: Boost listens for focusout on the document, and would take
        // this one for the button losing focus and let its tooltip back.
        var hideTooltip = function(button) {
            button.dispatchEvent(new MouseEvent('mouseout', {bubbles: false}));
            button.dispatchEvent(new FocusEvent('focusout', {bubbles: false}));
        };
        var markedButton = function(e) {
            var button = e.target.closest ? e.target.closest('[data-toggler="drawers"]') : null;
            return (button && button.dataset.restoreTooltipOnBlur !== undefined) ? button : null;
        };

        document.addEventListener('click', function(e) {
            var button = e.target.closest('[data-toggler="drawers"]');
            if (button) {
                hideTooltip(button);
            }
        });

        document.addEventListener('inserted.bs.tooltip', function(e) {
            var button = markedButton(e);
            var tip = button ? document.getElementById(button.getAttribute('aria-describedby')) : null;
            if (tip) {
                tip.style.visibility = 'hidden';
            }
        });

        document.addEventListener('shown.bs.tooltip', function(e) {
            var button = markedButton(e);
            if (button) {
                hideTooltip(button);
            }
        });
    };

    // ---------------------------------------------------------------
    // Main setup
    // ---------------------------------------------------------------

    /**
     * Build and inject the cog popover.
     *
     * @param {string} courseUrl The course home URL.
     * @param {number} courseId The course ID.
     * @param {number} section0Modal Whether section 0 modal mode is enabled.
     * @param {number} unreadCount Number of unread forum posts in section 0.
     */
    var setup = function(courseUrl, courseId, section0Modal, unreadCount) {
        // Ensure the .format-simple body class is present.
        if (!document.body.classList.contains('format-simple')) {
            return;
        }

        // Skip on embedded/fullscreen layouts (e.g. grading interfaces).
        if (document.body.classList.contains('pagelayout-embedded')) {
            return;
        }

        // Extract nav items from secondary navigation.
        var secnav = document.querySelector('.secondary-navigation');
        var rawItems = secnav ? extractNavItems(secnav) : [];

        // Determine whether to show home button.
        var showhome = courseUrl && !isOnCourseMainPage(courseUrl);

        // Determine whether to show modal button.
        var showmodal = !!(section0Modal && courseId);

        // The dark mode toggle is always available on every course page.

        // Prepare template context with resolved image paths.
        var wwwroot = (window.M && M.cfg && M.cfg.wwwroot) || '';
        var templateItems = rawItems.map(function(item) {
            var isimg = item.icon.indexOf('img:') === 0;
            return {
                url: item.url,
                icon: isimg ? wwwroot + item.icon.substring(4) : item.icon,
                text: item.text,
                active: item.active,
                isimg: isimg
            };
        });

        var context = {
            hasitems: templateItems.length > 0,
            items: templateItems,
            coursetools: langStrings.coursetools,
            showhome: showhome,
            courseurl: courseUrl,
            backtocourse: langStrings.backtocourse,
            showmodal: showmodal,
            courseinfo: langStrings.courseinfo,
            unreadcount: unreadCount,
            hasunread: unreadCount > 0,
            unreadlabel: unreadCount + ' ' + langStrings.unreadposts,
            darkmodelabel: langStrings.darkmode,
            darkicon: resolveThemeIcon(),
            islight: darkTheme === 'light',
            isdark: darkTheme === 'dark',
            isauto: darkTheme === 'auto',
            lightlabel: langStrings.darkmodelight,
            darklabel: langStrings.darkmodedark,
            autolabel: langStrings.darkmodeauto,
            darkfromlabel: langStrings.darkmodefrom,
            darkuntillabel: langStrings.darkmodeuntil,
            darkstart: darkStart,
            darkend: darkEnd
        };

        Templates.render('format_simple/local/cog_container', context).then(function(html) {
            var temp = document.createElement('div');
            temp.innerHTML = html;
            var container = temp.firstElementChild;
            document.body.appendChild(container);

            // Wire up cog popover toggle.
            var btn = container.querySelector('.simple-cog-btn');
            var popover = container.querySelector('.simple-cog-popover');
            if (btn && popover) {
                btn.addEventListener('click', function(e) {
                    e.stopPropagation();
                    var open = popover.classList.toggle('is-open');
                    btn.classList.toggle('is-open', open);
                    btn.setAttribute('aria-expanded', open);
                });

                document.addEventListener('click', function(e) {
                    if (!container.contains(e.target)) {
                        popover.classList.remove('is-open');
                        btn.classList.remove('is-open');
                        btn.setAttribute('aria-expanded', 'false');
                    }
                });

                document.addEventListener('keydown', function(e) {
                    if (e.key === 'Escape' && popover.classList.contains('is-open')) {
                        popover.classList.remove('is-open');
                        btn.classList.remove('is-open');
                        btn.setAttribute('aria-expanded', 'false');
                        btn.focus();
                    }
                });

                // Hide the original secondary navigation.
                if (secnav) {
                    secnav.style.display = 'none';
                }
            }

            // Wire up section 0 modal button.
            var modalBtn = container.querySelector('.simple-s0-modal-btn');
            if (modalBtn && courseId) {
                modalBtn.addEventListener('click', function() {
                    modalTrigger = modalBtn;
                    openSection0Modal(courseId);
                });
            }

            // Wire up dark mode toggle and apply the resolved theme.
            setupDarkModeToggle(container);
            applyTheme();
            startAutoCheckTimer();

            return undefined;
        }).catch(function() {
            // Cog container rendering failed — fall back silently.
        });
    };

    return {
        /**
         * Initialise the cog navigation.
         *
         * Safe to call multiple times — only runs once.
         *
         * @param {string} courseUrl The course home URL.
         * @param {number} courseId The course ID.
         * @param {number} section0Modal Whether section 0 modal mode is enabled.
         * @param {number} unreadCount Number of unread forum posts in section 0.
         * @param {string} darktheme Theme preference: light, dark, or auto.
         * @param {string} darkstart Auto mode dark start time, HH:MM.
         * @param {string} darkend Auto mode dark end time, HH:MM.
         */
        init: function(courseUrl, courseId, section0Modal, unreadCount, darktheme, darkstart, darkend) {
            if (initialised) {
                return;
            }
            initialised = true;

            darkTheme = darktheme || 'light';
            darkStart = darkstart || '19:00';
            darkEnd = darkend || '07:00';

            // Apply the theme immediately so pages without the course-view inline
            // script (participants, grades, settings, ...) do not flash light.
            applyTheme();
            startAutoCheckTimer();

            if (document.body.classList.contains('format-simple')) {
                linkForumTitle();
                dismissDrawerTooltips();
            }

            // Browsers throttle setInterval heavily in a backgrounded tab — Chrome's
            // "intensive throttling" can stretch a 60-second interval out to once an
            // hour once a tab has been hidden for a while — so the interval above
            // alone cannot be relied on to catch auto mode's boundary while the
            // student is working in another tab, which is exactly the situation a
            // scheduled theme change is meant for. Re-checking the instant the tab
            // becomes visible again catches that case immediately, no refresh
            // needed, regardless of how long the interval itself was starved for.
            document.addEventListener('visibilitychange', function() {
                if (!document.hidden) {
                    applyTheme(true, 3000);
                }
            });

            // Load language strings before building the UI.
            Str.get_strings([
                {key: 'backtocourse', component: 'format_simple'},
                {key: 'coursetools', component: 'format_simple'},
                {key: 'courseinfo', component: 'format_simple'},
                {key: 'close', component: 'format_simple'},
                {key: 'loading', component: 'format_simple'},
                {key: 'failedtoload', component: 'format_simple'},
                {key: 'unreadposts', component: 'format_simple'},
                {key: 'darkmode', component: 'format_simple'},
                {key: 'darkmode_light', component: 'format_simple'},
                {key: 'darkmode_dark', component: 'format_simple'},
                {key: 'darkmode_auto', component: 'format_simple'},
                {key: 'darkmode_from', component: 'format_simple'},
                {key: 'darkmode_until', component: 'format_simple'},
            ]).then(function(strings) {
                langStrings.backtocourse = strings[0];
                langStrings.coursetools = strings[1];
                langStrings.courseinfo = strings[2];
                langStrings.close = strings[3];
                langStrings.loading = strings[4];
                langStrings.failedtoload = strings[5];
                langStrings.unreadposts = strings[6];
                langStrings.darkmode = strings[7];
                langStrings.darkmodelight = strings[8];
                langStrings.darkmodedark = strings[9];
                langStrings.darkmodeauto = strings[10];
                langStrings.darkmodefrom = strings[11];
                langStrings.darkmodeuntil = strings[12];

                setup(courseUrl, courseId, section0Modal, unreadCount);
                return;
            }).catch(function() {
                // Fallback: use English strings if loading fails.
                langStrings.backtocourse = 'Back to course';
                langStrings.coursetools = 'Course tools';
                langStrings.courseinfo = 'Course Info';
                langStrings.close = 'Close';
                langStrings.loading = 'Loading...';
                langStrings.failedtoload = 'Failed to load course info.';
                langStrings.unreadposts = 'Unread posts';
                langStrings.darkmode = 'Dark mode';
                langStrings.darkmodelight = 'Light';
                langStrings.darkmodedark = 'Dark';
                langStrings.darkmodeauto = 'Auto';
                langStrings.darkmodefrom = 'Dark from';
                langStrings.darkmodeuntil = 'until';

                setup(courseUrl, courseId, section0Modal, unreadCount);
            });
        }
    };
});
