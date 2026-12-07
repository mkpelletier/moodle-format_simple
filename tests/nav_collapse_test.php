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

namespace format_simple;

defined('MOODLE_INTERNAL') || die();

global $CFG;
require_once($CFG->dirroot . '/course/lib.php');

/**
 * Tests for the unit navigation's auto-collapse setting and the per-user pin.
 *
 * @package    format_simple
 * @copyright  2026 South African Theological Seminary <ict@sats.ac.za>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 * @covers     \format_simple\output\courseformat\content
 * @covers     ::format_simple_user_preferences
 */
final class nav_collapse_test extends \advanced_testcase {
    /**
     * Build a Simple format course with a student enrolled.
     *
     * @return array{0: \stdClass, 1: \stdClass} The course and the student.
     */
    protected function make_course(): array {
        $generator = $this->getDataGenerator();
        $course = $generator->create_course(
            ['format' => 'simple', 'numsections' => 2],
            ['createsections' => true]
        );
        $student = $generator->create_user();
        $generator->enrol_user($student->id, $course->id, 'student');

        return [$course, $student];
    }

    /**
     * Export the course content as the current user and render it.
     *
     * @param \stdClass $course The course.
     * @return array{0: \stdClass, 1: string} The exported data and the rendered HTML.
     */
    protected function render_content(\stdClass $course): array {
        global $PAGE;

        $PAGE->set_url('/course/view.php', ['id' => $course->id]);

        $format = course_get_format($course->id);
        $renderer = $format->get_renderer($PAGE);
        $outputclass = $format->get_output_classname('content');
        $data = (new $outputclass($format))->export_for_template($renderer);

        return [$data, $renderer->render_from_template('format_simple/local/content', $data)];
    }

    /**
     * Set the course's collapse delay.
     *
     * @param \stdClass $course The course.
     * @param int $seconds The delay, 0 for never.
     */
    protected function set_delay(\stdClass $course, int $seconds): void {
        course_get_format($course->id)->update_course_format_options(['id' => $course->id, 'navcollapse' => $seconds]);
        rebuild_course_cache($course->id, true);
    }

    /**
     * A course that never set the option keeps the 3 second collapse, and offers the pin.
     */
    public function test_default_keeps_three_seconds(): void {
        $this->resetAfterTest();
        [$course, $student] = $this->make_course();
        $this->setUser($student);

        [$data, $html] = $this->render_content($course);

        $this->assertSame(3, $data->navcollapse);
        $this->assertFalse($data->navpinned);
        $this->assertTrue($data->shownavpin);
        $this->assertStringContainsString('data-navcollapse="3"', $html);
        $this->assertStringContainsString('data-navpinned="false"', $html);
        $this->assertStringContainsString('data-action="toggle-navpin"', $html);
        $this->assertStringContainsString('aria-pressed="false"', $html);
    }

    /**
     * Each delay reaches the page, and Never takes the pin away, as there is nothing to pin.
     */
    public function test_delay_is_exported_and_never_hides_the_pin(): void {
        $this->resetAfterTest();
        [$course, $student] = $this->make_course();
        $this->setUser($student);

        foreach ([10 => true, 0 => false, 3 => true] as $seconds => $haspin) {
            $this->set_delay($course, $seconds);
            [$data, $html] = $this->render_content($course);

            $this->assertSame($seconds, $data->navcollapse);
            $this->assertSame($haspin, $data->shownavpin);
            $this->assertStringContainsString('data-navcollapse="' . $seconds . '"', $html);
            $this->assertSame($haspin, str_contains($html, 'data-action="toggle-navpin"'));
        }
    }

    /**
     * A negative value cannot become a negative delay.
     *
     * The format API drops values that are not on the menu, so this is written straight to
     * the table, as a restore or a database edit could.
     */
    public function test_negative_delay_is_treated_as_never(): void {
        global $DB;

        $this->resetAfterTest();
        [$course, $student] = $this->make_course();
        $this->setUser($student);
        $DB->set_field('course_format_options', 'value', -5, [
            'courseid' => $course->id,
            'format' => 'simple',
            'sectionid' => 0,
            'name' => 'navcollapse',
        ]);
        rebuild_course_cache($course->id, true);

        [$data] = $this->render_content($course);

        $this->assertSame(0, $data->navcollapse);
        $this->assertFalse($data->shownavpin);
    }

    /**
     * The user's pin is read back on every course in the format.
     */
    public function test_pin_preference_is_exported(): void {
        $this->resetAfterTest();
        [$course, $student] = $this->make_course();
        $this->setUser($student);
        set_user_preference('format_simple_navpinned', 1);

        [$data, $html] = $this->render_content($course);

        $this->assertTrue($data->navpinned);
        $this->assertStringContainsString('data-navpinned="true"', $html);
        $this->assertStringContainsString('aria-pressed="true"', $html);
    }

    /**
     * A guest cannot save preferences, so is not offered the pin.
     */
    public function test_guest_is_not_offered_the_pin(): void {
        $this->resetAfterTest();
        [$course] = $this->make_course();
        $this->setGuestUser();

        [$data, $html] = $this->render_content($course);

        $this->assertFalse($data->shownavpin);
        $this->assertStringNotContainsString('data-action="toggle-navpin"', $html);
    }

    /**
     * Editing mode shows every unit and never collapses the nav, so it has no pin.
     */
    public function test_editing_mode_is_not_offered_the_pin(): void {
        global $USER;

        $this->resetAfterTest();
        [$course] = $this->make_course();
        $this->setAdminUser();
        $USER->editing = 1;

        [$data, $html] = $this->render_content($course);

        // Since 5.1, core flags the add-activity control the editing view uses as deprecated.
        // That is separate from the pin, so the notice is allowed here.
        $this->resetDebugging();

        $this->assertTrue($data->editing);
        $this->assertFalse($data->shownavpin);
        $this->assertStringNotContainsString('data-action="toggle-navpin"', $html);
    }

    /**
     * The pin can be set through core's preference web service, but only by its owner.
     */
    public function test_pin_preference_is_registered_for_its_owner_only(): void {
        $this->resetAfterTest();
        [, $student] = $this->make_course();
        $other = $this->getDataGenerator()->create_user();
        $this->setUser($student);

        $definition = \core_user::get_preference_definition('format_simple_navpinned');
        $this->assertSame(PARAM_BOOL, $definition['type']);

        $this->assertTrue(\core_user::can_edit_preference('format_simple_navpinned', $student));
        $this->assertFalse(\core_user::can_edit_preference('format_simple_navpinned', $other));
    }
}
