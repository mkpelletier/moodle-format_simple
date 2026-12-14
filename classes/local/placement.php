<?php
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

namespace format_simple\local;

use core_courseformat\formatactions;

/**
 * Where a newly inserted activity ends up in its section.
 *
 * Moodle keeps one order for the whole section, but this format shows it as separate zones. An
 * activity inserted next to an item from another zone would take a place among its own zone that
 * the teacher neither chose nor could predict, and could even replace the featured content.
 *
 * @package    format_simple
 * @copyright  2026 South African Theological Seminary <ict@sats.ac.za>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class placement {
    /**
     * Send a new activity to the end of its section if it was inserted into another zone.
     *
     * @param int $courseid The course id.
     * @param int $cmid The new course module id.
     * @param int $beforecmid The course module it was inserted before.
     */
    public static function settle_inserted_cm(int $courseid, int $cmid, int $beforecmid): void {
        global $CFG;

        $modinfo = get_fast_modinfo($courseid);
        $cms = $modinfo->get_cms();
        if (!isset($cms[$cmid]) || !isset($cms[$beforecmid])) {
            return;
        }

        $cm = $cms[$cmid];
        $section = $cm->get_section_info();
        $sequence = $modinfo->sections[$section->section] ?? [];
        $position = array_search($cmid, $sequence);
        if ($position === false || ($sequence[$position + 1] ?? null) != $beforecmid) {
            return;
        }

        // Section 0 is one flat list, so everything stays where it was put.
        if ((int) $section->section === 0) {
            return;
        }

        // A label introduces whatever follows it, so it belongs wherever it was put.
        $zone = \format_simple::get_activity_zone($cm);
        if ($zone === 'label' || $zone === 'hidden') {
            return;
        }

        // For the same reason, inserting above a label means inserting into the zone of the
        // activity the label introduces. A label with nothing after it belongs to no zone.
        $targetzone = null;
        foreach (array_slice($sequence, $position + 1) as $nextid) {
            $next = $cms[$nextid];
            $nextzone = \format_simple::get_activity_zone($next);
            if ($nextzone !== 'label' && $nextzone !== 'hidden' && $next->is_visible_on_course_page()) {
                $targetzone = $nextzone;
                break;
            }
        }
        if ($targetzone === null || $targetzone === $zone) {
            return;
        }

        // Newer versions of Moodle deprecate moveto_module() in favour of this action.
        $actions = formatactions::cm($courseid);
        if (method_exists($actions, 'move_end_section')) {
            $actions->move_end_section($cmid, $section->id);
        } else {
            require_once($CFG->dirroot . '/course/lib.php');
            moveto_module($cm, $section);
        }
    }
}
