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

/**
 * Language strings for format_simple.
 *
 * @package    format_simple
 * @copyright  2025 South African Theological Seminary <ict@sats.ac.za>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

defined('MOODLE_INTERNAL') || die();

$string['addsection'] = 'Add unit';
$string['backtocourse'] = 'Back to course';
$string['backtoforumindex'] = 'Back to all discussions in {$a}';
$string['brandcolour'] = 'Brand colour';
$string['brandcolour_desc'] = 'A hex colour such as #2563eb. It is used as given where it reads clearly; where it would be too pale for text on white, or too dark for text in dark mode, the format adjusts its shade for that use only. The lighter tints are worked out from it automatically.';
$string['close'] = 'Close';
$string['colourheading'] = 'Colours';
$string['colourheading_desc'] = 'The accent colour used across every course in this format: the highlighted unit in the navigation panel, the background wash behind the course, the Course Info badge, and the course tool buttons. Both light and dark mode follow it.';
$string['colourscheme'] = 'Colour source';
$string['colourscheme_custom'] = 'Custom brand colour';
$string['colourscheme_default'] = 'Built-in blue';
$string['colourscheme_desc'] = 'Where the accent colour comes from. The theme\'s brand colour is read from the active theme\'s settings, or its parent theme\'s if it has none of its own. If no hex brand colour is found there, the built-in blue is used.';
$string['colourscheme_theme'] = 'Theme brand colour';
$string['completedname'] = '{$a} is complete';
$string['courseinfo'] = 'Course Info';
$string['coursetools'] = 'Course tools';
$string['currentsection'] = 'This unit';
$string['darkmode'] = 'Dark mode';
$string['darkmode_auto'] = 'Auto';
$string['darkmode_dark'] = 'Dark';
$string['darkmode_from'] = 'Dark from';
$string['darkmode_light'] = 'Light';
$string['darkmode_until'] = 'until';
$string['deletesection'] = 'Delete unit';
$string['editsection'] = 'Edit unit';
$string['exitfullscreen'] = 'Exit fullscreen';
$string['failedtoload'] = 'Failed to load course info.';
$string['hiddensections'] = 'Hidden sections';
$string['hiddensections_help'] = 'Whether hidden sections are shown as not available or are completely invisible.';
$string['hidefromothers'] = 'Hide unit';
$string['indexicon'] = 'Unit index icon';
$string['indexicon_help'] = 'An optional Font Awesome icon name, such as fa-book or fa-pen, shown for this unit in the navigation panel. Where the unit has activities with completion tracking the icon sits inside the progress ring, and a green tick replaces it once every activity is complete. Leave empty to show progress alone.';
$string['learningoutcomes'] = 'Learning outcomes';
$string['learningoutcomes_help'] = 'Enter one learning outcome per line. These will be displayed in a popout panel for students to see the objectives for this unit.';
$string['loading'] = 'Loading...';
$string['markcompletename'] = 'Mark {$a} as complete';
$string['marknotcompletename'] = 'Mark {$a} as not complete';
$string['navcollapse'] = 'Collapse the unit navigation';
$string['navcollapse_help'] = 'In view mode, the unit navigation narrows to a strip of progress indicators once the pointer leaves it, and opens again when the pointer or keyboard focus returns. Choose how long it waits, or Never to keep it open. When it collapses, each student can still pin it open for themselves.';
$string['navcollapseafter'] = 'After {$a} seconds';
$string['navcollapsenever'] = 'Never';
$string['navpanel'] = 'Unit navigation';
$string['navpin'] = 'Keep navigation open';
$string['newsectionname'] = 'New unit';
$string['nocoursesections'] = 'No units have been added to this course yet.';
$string['nooutcomes'] = 'No learning outcomes defined for this unit.';
$string['notcompletedname'] = '{$a} is not complete';
$string['outcomesbtn'] = 'Outcomes';
$string['plugin_description'] = 'A clean, minimalist course format that presents content one unit at a time. Each unit displays learning outcomes, related resources, and related activities in distinct zones for a focused learning experience.';
$string['pluginname'] = 'Simple format';
$string['primarycontent'] = 'Featured learning content';
$string['primarycontent_auto'] = 'Automatic (first item)';
$string['primarycontent_help'] = 'Select which learning content item to display inline as the featured content for this unit. Other learning items will appear as secondary cards. If set to automatic, the first learning content item is used.';
$string['privacy:metadata:preference:format_simple_darkend'] = 'The time of day auto dark mode ends, in the Simple course format.';
$string['privacy:metadata:preference:format_simple_darkstart'] = 'The time of day auto dark mode starts, in the Simple course format.';
$string['privacy:metadata:preference:format_simple_darktheme'] = 'Your chosen colour theme for the Simple course format (light, dark, or auto).';
$string['privacy:metadata:preference:format_simple_navpinned'] = 'Whether you pinned the unit navigation open in the Simple course format.';
$string['progress_complete'] = 'Complete';
$string['progress_inprogress'] = 'In progress ({$a}%)';
$string['progress_notstarted'] = 'Not started';
$string['progress_restricted'] = 'Restricted';
$string['restricted_info'] = 'This unit is not yet available. Complete the following requirements:';
$string['restricted_prereqs'] = 'Prerequisites';
$string['returntoforumindex'] = 'Return to Forum Index';
$string['section0modal'] = 'Show Course Info as overlay';
$string['section0modal_help'] = 'When enabled, the Course Info section is displayed in a floating overlay accessible from a tab on every course page, instead of being shown inline in the navigation panel.';
$string['section0name'] = 'General';
$string['sectionname'] = 'Unit';
$string['selectunit'] = 'Select unit';
$string['showcoursemenu'] = 'Show course menu';
$string['showfromothers'] = 'Show unit';
$string['showindexactivities'] = 'Show activities in the unit index';
$string['showindexactivities_help'] = 'When enabled, the unit currently being viewed lists its completion-tracked activities in the navigation panel, each with an indicator showing whether it is complete. Only the selected unit lists its activities, so the panel stays a list of units.';
$string['showsection0banner'] = 'Show course banner';
$string['showsection0banner_help'] = 'Display a hero banner at the top of the Course Info section showing the course name and image.';
$string['skipsingleforumindex'] = 'Open single Q&A discussions directly';
$string['skipsingleforumindex_help'] = 'When enabled, a Q&A forum that holds only one discussion a student can see opens straight into that discussion from the course page, instead of a list with a single entry. This includes a question posted as one copy per group. Anyone who can see all groups, such as teachers, still sees the list of discussions. The forum title on the discussion page links back to the list, where the forum description is shown.';
$string['togglefullscreen'] = 'Toggle fullscreen';
$string['togglenav'] = 'Toggle navigation';
$string['unreadcount'] = '{$a} unread';
$string['unreadposts'] = 'Unread posts';
$string['zone_activities'] = 'Related Activities';
$string['zone_learningcontent'] = 'Learning Content';
$string['zone_resources'] = 'Related Resources';
