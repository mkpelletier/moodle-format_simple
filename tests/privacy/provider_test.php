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

namespace format_simple\privacy;

use core_privacy\local\metadata\collection;
use core_privacy\local\request\writer;
use core_privacy\tests\provider_testcase;

/**
 * Tests for the privacy provider.
 *
 * @package    format_simple
 * @copyright  2026 South African Theological Seminary <ict@sats.ac.za>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 * @covers     \format_simple\privacy\provider
 */
final class provider_test extends provider_testcase {
    /**
     * Every preference the plugin stores is declared.
     */
    public function test_get_metadata(): void {
        $items = provider::get_metadata(new collection('format_simple'))->get_collection();
        $names = array_map(fn($item) => $item->get_name(), $items);

        $this->assertEqualsCanonicalizing([
            'format_simple_darktheme',
            'format_simple_darkstart',
            'format_simple_darkend',
            'format_simple_navpinned',
        ], $names);
    }

    /**
     * Only the preferences the user has set are exported, with their values.
     */
    public function test_export_user_preferences(): void {
        $this->resetAfterTest();
        $user = $this->getDataGenerator()->create_user();
        set_user_preference('format_simple_navpinned', 1, $user);
        set_user_preference('format_simple_darktheme', 'dark', $user);

        provider::export_user_preferences($user->id);

        $writer = writer::with_context(\context_system::instance());
        $this->assertTrue($writer->has_any_data());
        $prefs = $writer->get_user_preferences('format_simple');
        $this->assertEquals('1', $prefs->format_simple_navpinned->value);
        $this->assertEquals('dark', $prefs->format_simple_darktheme->value);
        $this->assertFalse(property_exists($prefs, 'format_simple_darkstart'));
    }
}
