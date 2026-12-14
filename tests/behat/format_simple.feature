@format @format_simple
Feature: Simple format course display and navigation
  In order to use the Simple course format
  As a teacher
  I need to create and navigate a course using the Simple format

  Background:
    Given the following "users" exist:
      | username | firstname | lastname | email                |
      | teacher1 | Teacher   | 1        | teacher1@example.com |
      | student1 | Student   | 1        | student1@example.com |
    And the following "courses" exist:
      | fullname | shortname | format | numsections |
      | Course 1 | C1        | simple | 3           |
    And the following "course enrolments" exist:
      | user     | course | role           |
      | teacher1 | C1     | editingteacher |
      | student1 | C1     | student        |

  Scenario: Teacher can view the course in Simple format
    Given I log in as "teacher1"
    When I am on "Course 1" course homepage
    Then I should see "Course 1"

  Scenario: View the default section 0 name
    Given I log in as "teacher1"
    And I am on "Course 1" course homepage with editing mode on
    When I navigate to "Settings" in current page administration
    Then I should see "Simple format"

  Scenario: Teacher can view course with activities
    Given the following "activities" exist:
      | activity | name            | intro           | course | idnumber | section |
      | page     | Test Page       | Page content    | C1     | page1    | 1       |
    And I log in as "teacher1"
    When I am on "Course 1" course homepage
    Then I should see "Unit 1"

  Scenario: Student can view course content
    Given the following "activities" exist:
      | activity | name       | intro        | course | idnumber | section |
      | page     | Study Page | Page content | C1     | page1    | 1       |
    And I log in as "student1"
    When I am on "Course 1" course homepage
    Then I should see "Course 1"

  Scenario: Course format is set to Simple
    Given I log in as "teacher1"
    When I am on "Course 1" course homepage
    Then I should see "Unit 1"
    And I should see "Unit 2"
    And I should see "Unit 3"

  @javascript
  Scenario: A course can keep the unit navigation open
    Given I log in as "teacher1"
    And I am on "Course 1" course homepage
    And "#format-simple-root[data-navcollapse='3']" "css_element" should exist
    When I am on the "Course 1" "course editing" page
    And I expand all fieldsets
    And I set the field "Collapse the unit navigation" to "Never"
    And I press "Save and display"
    And I log out
    And I log in as "student1"
    And I am on "Course 1" course homepage
    Then "#format-simple-root[data-navcollapse='0']" "css_element" should exist
    And "[data-action='toggle-navpin']" "css_element" should not exist

  @javascript
  Scenario: A student's pin keeps the unit navigation open across visits
    Given I log in as "student1"
    And I am on "Course 1" course homepage
    When I click on "[data-action='toggle-navpin']" "css_element"
    Then "[data-action='toggle-navpin'][aria-pressed='true']" "css_element" should exist
    And I reload the page
    And "[data-action='toggle-navpin'][aria-pressed='true']" "css_element" should exist
    And I hover ".simple-content" "css_element"
    And I wait "4" seconds
    And ".simple-nav.is-collapsed" "css_element" should not exist
    And I click on "[data-action='toggle-navpin']" "css_element"
    And I reload the page
    And "[data-action='toggle-navpin'][aria-pressed='false']" "css_element" should exist

  @javascript
  Scenario: Keyboard focus keeps the unit navigation open
    Given I log in as "student1"
    And I am on "Course 1" course homepage
    When I press tab key in ".simple-nav-item[data-section='1']" "css_element"
    And I hover ".simple-content" "css_element"
    And I wait "4" seconds
    Then ".simple-nav.is-collapsed" "css_element" should not exist
    And I click on ".simple-content" "css_element"
    And I wait "4" seconds
    And ".simple-nav.is-collapsed" "css_element" should exist

  @javascript
  Scenario: The unit navigation pin is not offered while editing
    Given I log in as "teacher1"
    When I am on "Course 1" course homepage with editing mode on
    Then "[data-action='toggle-navpin']" "css_element" should not exist

  @javascript
  Scenario: A blocks drawer button's tooltip does not stay up over the other button
    Given the following "blocks" exist:
      | blockname    | contextlevel | reference | pagetypepattern | defaultregion |
      | online_users | Course       | C1        | course-view-*   | side-pre      |
    And the following "user preferences" exist:
      | user     | preference               | value |
      | teacher1 | behat_keep_drawer_closed | 1     |
    And I log in as "teacher1"
    And I am on "Course 1" course homepage
    # The drawer's open and close buttons share a corner, so a tooltip left up on one covers
    # the other.
    And I hover ".drawer-right-toggle [data-toggler='drawers']" "css_element"
    And "//div[contains(@class, 'tooltip') and contains(@class, 'show')][contains(., 'Open block drawer')]" "xpath_element" should exist
    When I click on ".drawer-right-toggle [data-toggler='drawers']" "css_element"
    Then "//div[contains(@class, 'tooltip') and contains(@class, 'show')][contains(., 'Open block drawer')]" "xpath_element" should not exist
    And I hover ".drawer-right [data-action='closedrawer']" "css_element"
    And I click on ".drawer-right [data-action='closedrawer']" "css_element"
    And "//div[contains(@class, 'tooltip') and contains(@class, 'show')][contains(., 'Close block drawer')]" "xpath_element" should not exist

  @javascript
  Scenario: A teacher can insert an activity between two others
    Given the following "activities" exist:
      | activity | name         | course | idnumber | section |
      | page     | Main page    | C1     | page1    | 1       |
      | folder   | First folder | C1     | folder1  | 1       |
      | folder   | Last folder  | C1     | folder2  | 1       |
      | forum    | Only forum   | C1     | forum1   | 1       |
    And I log in as "teacher1"
    And I am on "Course 1" course homepage with editing mode on
    # The first piece of learning content is featured, so nothing can be added above it.
    And "Insert content before 'Main page'" "button" should not exist
    # The button must not be mistaken for inline content, which hides the activity's card.
    And "Last folder" "link" should be visible
    When I hover "Insert content before 'Last folder'" "button"
    And I click on "Insert content before 'Last folder'" "button"
    And I click on "Activity or resource" "button" in the ".simple-cm-insert .dropdown-menu.show" "css_element"
    Then I should see "Assignment" in the "Add an activity or resource" "dialogue"
