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
 * Tests for adding an activity above an existing one.
 *
 * @package    format_simple
 * @copyright  2026 South African Theological Seminary <ict@sats.ac.za>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 * @covers     \format_simple\local\placement
 * @covers     \format_simple\output\courseformat\content\section
 * @covers     ::format_simple_coursemodule_edit_post_actions
 */
final class insert_activity_test extends \advanced_testcase {
    /** @var \stdClass The course under test. */
    protected \stdClass $course;

    #[\Override]
    protected function setUp(): void {
        parent::setUp();
        $this->resetAfterTest(true);
        $this->setAdminUser();
        $this->course = $this->make_course('simple');
    }

    /**
     * Create a course.
     *
     * @param string $format The course format.
     * @return \stdClass The course.
     */
    protected function make_course(string $format): \stdClass {
        return $this->getDataGenerator()->create_course(
            ['format' => $format, 'numsections' => 2],
            ['createsections' => true]
        );
    }

    /**
     * Add an activity.
     *
     * @param string $modname The module type.
     * @param string $name The activity name.
     * @param int $beforemod The course module to insert it before, or 0 to add it at the end.
     * @param int $section The section number.
     * @return int The course module id.
     */
    protected function add(string $modname, string $name, int $beforemod = 0, int $section = 1): int {
        return (int) $this->getDataGenerator()->create_module($modname, [
            'course' => $this->course->id,
            'section' => $section,
            'name' => $name,
            // A label takes its name from its text.
            'intro' => $name,
            'introformat' => FORMAT_HTML,
            'beforemod' => $beforemod,
        ])->cmid;
    }

    /**
     * The names in a section, in Moodle's own order.
     *
     * @param int $section The section number.
     * @return string[] The names.
     */
    protected function order(int $section = 1): array {
        $modinfo = get_fast_modinfo($this->course->id);
        return array_map(fn($cmid) => $modinfo->get_cm($cmid)->name, $modinfo->sections[$section]);
    }

    /**
     * Export a section's template data.
     *
     * @param int $section The section number.
     * @return \stdClass The exported data.
     */
    protected function export(int $section = 1): \stdClass {
        global $PAGE;

        $PAGE->set_url('/course/view.php', ['id' => $this->course->id]);
        $format = course_get_format($this->course->id);
        $outputclass = $format->get_output_classname('content\\section');
        $widget = new $outputclass($format, get_fast_modinfo($this->course->id)->get_section_info($section));
        return $widget->export_for_template($format->get_renderer($PAGE));
    }

    /**
     * An activity inserted among its own kind stays exactly where it was put.
     */
    public function test_same_zone_stays_in_place(): void {
        $this->add('folder', 'R1');
        $this->add('forum', 'A1');
        $r2 = $this->add('folder', 'R2');
        $this->add('folder', 'New', $r2);

        $this->assertSame(['R1', 'A1', 'New', 'R2'], $this->order());
        $this->assertSame(['R1', 'New', 'R2'], array_column($this->export()->resources, 'name'));
    }

    /**
     * An activity inserted into another zone goes to the end of its own.
     */
    public function test_other_zone_goes_to_the_end(): void {
        $r1 = $this->add('folder', 'R1');
        $this->add('forum', 'A1');
        $this->add('forum', 'New', $r1);

        $this->assertSame(['A1', 'New'], array_column($this->export()->activities, 'name'));
    }

    /**
     * Learning content inserted among the resources does not take over as the featured item.
     */
    public function test_other_zone_does_not_replace_featured_content(): void {
        $label = $this->add('label', 'Introduces R1');
        $r1 = $this->add('folder', 'R1');
        $this->add('page', 'Featured');
        $this->add('page', 'New 1', $r1);
        // Above the label counts as among the resources too.
        $this->add('page', 'New 2', $label);

        $learning = $this->export()->learningcontent;
        $this->assertSame(['Featured', 'New 1', 'New 2'], array_column($learning, 'name'));
        $this->assertTrue($learning[0]->isprimary);
    }

    /**
     * A label introduces whatever it was placed above, so it is never moved.
     */
    public function test_label_stays_in_place(): void {
        $r1 = $this->add('folder', 'R1');
        $this->add('forum', 'A1');
        $this->add('label', 'Intro', $r1);

        $this->assertSame(['Intro', 'R1', 'A1'], $this->order());
    }

    /**
     * Section 0 is one flat list, so any activity can go anywhere.
     */
    public function test_section_0_keeps_any_position(): void {
        $r1 = $this->add('folder', 'R1', 0, 0);
        $this->add('folder', 'R2', 0, 0);
        $this->add('forum', 'New', $r1, 0);

        $this->assertSame(['New', 'R1', 'R2'], $this->order(0));
    }

    /**
     * Courses in other formats are left alone.
     */
    public function test_other_formats_are_unaffected(): void {
        $this->course = $this->make_course('topics');
        $r1 = $this->add('folder', 'R1');
        $this->add('folder', 'R2');
        $this->add('forum', 'New', $r1);

        $this->assertSame(['New', 'R1', 'R2'], $this->order());
    }

    /**
     * While editing, every item but a featured one at the top offers an insert button.
     */
    public function test_insert_buttons(): void {
        global $USER;

        $this->add('label', 'Introduces the page');
        $this->add('page', 'Featured');
        $second = $this->add('page', 'Second');
        $this->add('label', 'Introduces the folder');
        $this->add('folder', 'R1');
        $this->add('forum', 'A1');

        $this->assertFalse($this->export()->resources[0]->hasinsertbutton, 'Only offered while editing.');

        $USER->editing = 1;
        $data = $this->export();

        [$featured, $next] = $data->learningcontent;
        $this->assertFalse($featured->hasinsertbutton);
        $this->assertFalse($featured->precedinglabels[0]->hasinsertbutton);
        $this->assertTrue($next->hasinsertbutton);
        $this->assertStringContainsString('data-beforemod="' . $second . '"', $next->insertbutton);
        $this->assertTrue($data->resources[0]->hasinsertbutton);
        $this->assertTrue($data->resources[0]->precedinglabels[0]->hasinsertbutton);
        $this->assertTrue($data->activities[0]->hasinsertbutton);
    }

    /**
     * When the featured item was chosen and is not first, adding above the first one is safe.
     */
    public function test_insert_button_above_first_item_when_another_is_featured(): void {
        global $USER;

        $this->add('page', 'First');
        $chosen = $this->add('page', 'Chosen');
        $section = get_fast_modinfo($this->course->id)->get_section_info(1);
        course_get_format($this->course->id)->update_section_format_options(
            ['id' => $section->id, 'primarycontent' => $chosen]
        );

        $USER->editing = 1;
        [$first, $featured] = $this->export()->learningcontent;

        $this->assertTrue($featured->isprimary);
        $this->assertTrue($first->hasinsertbutton);
        $this->assertTrue($featured->hasinsertbutton);
    }
}
