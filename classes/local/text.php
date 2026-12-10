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

/**
 * Text helpers for data handed to the format's templates.
 *
 * @package    format_simple
 * @copyright  2025 South African Theological Seminary <ict@sats.ac.za>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class text {
    /**
     * Turns the HTML that format_string() returns into plain text for a template to escape.
     *
     * format_string() already escapes ampersands, so a name like "Q&A" comes back as
     * "Q&amp;A". Passed to a {{name}} tag, Mustache escapes it again and the page shows
     * "Q&amp;A". Decoding here leaves the template to do the one escape, which is also
     * safe inside attributes such as aria-label and title.
     *
     * @param string $formatted Text from format_string() or get_formatted_name().
     * @return string Plain text.
     */
    public static function plain(string $formatted): string {
        return html_entity_decode(strip_tags($formatted), ENT_QUOTES | ENT_HTML5, 'UTF-8');
    }
}
