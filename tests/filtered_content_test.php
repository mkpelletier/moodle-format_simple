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
require_once($CFG->libdir . '/filterlib.php');

/**
 * Tests that text filters run on label text and activity descriptions.
 *
 * Modules store that text formatted but unfiltered, for whoever displays it to filter. Filter
 * Codes tags showed up as plain text (issue #14) because the format did not.
 * The multi-language filter stands in for Filter Codes here, as it ships with Moodle: when it
 * runs, only the current language's span is left.
 *
 * @package    format_simple
 * @copyright  2026 South African Theological Seminary <ict@sats.ac.za>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 * @covers     \format_simple\output\courseformat\content\section
 */
final class filtered_content_test extends \advanced_testcase {
    /** @var string Text in two languages; filtered, only the English remains. */
    private const MULTILANG = '<span lang="en" class="multilang">Filtered English</span>'
        . '<span lang="fr" class="multilang">Unfiltered French</span>';

    /**
     * Turn the multi-language filter on, and build a course with a student in it.
     *
     * @return array{0: \stdClass, 1: \stdClass} The course and the student.
     */
    protected function setup_course(): array {
        filter_set_global_state('multilang', TEXTFILTER_ON);
        \filter_manager::reset_caches();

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
     * Render the course page content as the given user.
     *
     * @param \stdClass $course The course.
     * @param \stdClass $user The user.
     * @return string The HTML.
     */
    protected function render_content(\stdClass $course, \stdClass $user): string {
        global $PAGE;

        $this->setUser($user);
        $PAGE->set_url('/course/view.php', ['id' => $course->id]);

        $format = course_get_format($course->id);
        $renderer = $format->get_renderer($PAGE);
        $outputclass = $format->get_output_classname('content');
        $data = (new $outputclass($format))->export_for_template($renderer);

        return $renderer->render_from_template('format_simple/local/content', $data);
    }

    /**
     * A label's text is filtered, in a unit and in Course Info.
     */
    public function test_label_text_is_filtered(): void {
        $this->resetAfterTest();
        [$course, $student] = $this->setup_course();
        foreach ([0, 1] as $section) {
            $this->getDataGenerator()->create_module('label', [
                'course' => $course->id,
                'section' => $section,
                'intro' => self::MULTILANG,
            ]);
        }

        $html = $this->render_content($course, $student);

        $this->assertSame(2, substr_count($html, 'Filtered English'));
        $this->assertStringNotContainsString('Unfiltered French', $html);
    }

    /**
     * An activity description shown on the course page is filtered.
     */
    public function test_activity_description_is_filtered(): void {
        $this->resetAfterTest();
        [$course, $student] = $this->setup_course();
        $this->getDataGenerator()->create_module('forum', [
            'course' => $course->id,
            'section' => 1,
            'name' => 'Discussion',
            'intro' => self::MULTILANG,
            'showdescription' => 1,
        ]);

        $html = $this->render_content($course, $student);

        $this->assertStringContainsString('Filtered English', $html);
        $this->assertStringNotContainsString('Unfiltered French', $html);
    }

    /**
     * With the filter off, both languages show: the text reaches the page either way, so the
     * tests above prove the filter ran rather than that the text was dropped.
     */
    public function test_text_is_unchanged_when_the_filter_is_off(): void {
        $this->resetAfterTest();
        [$course, $student] = $this->setup_course();
        filter_set_global_state('multilang', TEXTFILTER_DISABLED);
        \filter_manager::reset_caches();
        $this->getDataGenerator()->create_module('label', [
            'course' => $course->id,
            'section' => 1,
            'intro' => self::MULTILANG,
        ]);

        $html = $this->render_content($course, $student);

        $this->assertStringContainsString('Filtered English', $html);
        $this->assertStringContainsString('Unfiltered French', $html);
    }
}
