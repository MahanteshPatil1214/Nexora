package com.nexora.config;

import com.nexora.entity.Category;
import com.nexora.entity.Comment;
import com.nexora.entity.Department;
import com.nexora.entity.Priority;
import com.nexora.entity.Request;
import com.nexora.entity.RequestHistory;
import com.nexora.entity.RequestStatus;
import com.nexora.entity.Role;
import com.nexora.entity.User;
import com.nexora.repository.CategoryRepository;
import com.nexora.repository.CommentRepository;
import com.nexora.repository.DepartmentRepository;
import com.nexora.repository.RequestHistoryRepository;
import com.nexora.repository.RequestRepository;
import com.nexora.repository.UserRepository;
import com.nexora.service.RequestNumberGenerator;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Seeds a realistic demo dataset on an empty database when demo mode is
 * explicitly enabled: campus departments and categories, student, technician
 * and demo admin accounts, and requests across every workflow status with
 * comments and history.
 *
 * <p>Disabled by default ({@code DEMO_DATA_ENABLED=false}). The local Docker
 * Compose stack enables it on an empty database; the production Compose stack
 * leaves it disabled. Existing data is never modified or removed.</p>
 */
@Component
@ConditionalOnProperty(name = "nexora.demo-data.enabled", havingValue = "true")
@Order(2)
public class DemoDataSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DemoDataSeeder.class);
    private static final SecureRandom PASSWORD_RANDOM = new SecureRandom();

    private final DepartmentRepository departmentRepository;
    private final CategoryRepository categoryRepository;
    private final UserRepository userRepository;
    private final RequestRepository requestRepository;
    private final RequestHistoryRepository requestHistoryRepository;
    private final CommentRepository commentRepository;
    private final PasswordEncoder passwordEncoder;
    private final RequestNumberGenerator requestNumberGenerator;
    private final String configuredPassword;

    public DemoDataSeeder(
            DepartmentRepository departmentRepository,
            CategoryRepository categoryRepository,
            UserRepository userRepository,
            RequestRepository requestRepository,
            RequestHistoryRepository requestHistoryRepository,
            CommentRepository commentRepository,
            PasswordEncoder passwordEncoder,
            RequestNumberGenerator requestNumberGenerator,
            @Value("${nexora.demo-data.password:}") String configuredPassword) {
        this.departmentRepository = departmentRepository;
        this.categoryRepository = categoryRepository;
        this.userRepository = userRepository;
        this.requestRepository = requestRepository;
        this.requestHistoryRepository = requestHistoryRepository;
        this.commentRepository = commentRepository;
        this.passwordEncoder = passwordEncoder;
        this.requestNumberGenerator = requestNumberGenerator;
        this.configuredPassword = configuredPassword;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (hasExistingData()) {
            log.info("Skipping demo data because the database already contains application data");
            return;
        }

        String password = configuredPassword == null ? "" : configuredPassword.trim();
        boolean generatedPassword = password.isEmpty();
        if (!generatedPassword && (password.length() < 8 || password.length() > 72)) {
            throw new IllegalStateException("DEMO_PASSWORD must be between 8 and 72 characters");
        }
        if (generatedPassword) {
            password = generatePassword();
        }

        LocalDateTime now = LocalDateTime.now().withNano(0);
        Map<String, Department> departments = seedDepartments();
        Map<String, Category> categories = seedCategories(departments);
        String passwordHash = passwordEncoder.encode(password);
        Users users = seedUsers(departments, passwordHash, now);
        int requestCount = seedRequests(users, categories, now);

        log.info("Created demo data: {} departments, {} categories, 3 students, 3 technicians, "
                + "1 demo admin and {} requests",
                departments.size(), categories.size(), requestCount);
        log.info("Demo accounts: student={}, technician={}, admin={}",
                DemoAccounts.STUDENT_EMAIL, DemoAccounts.TECHNICIAN_EMAIL, DemoAccounts.ADMIN_EMAIL);
        if (generatedPassword) {
            log.warn("DEMO_PASSWORD is not configured. Demo accounts use this generated password: {}", password);
            log.warn("Set DEMO_PASSWORD in .env to choose your own demo account password.");
        } else {
            log.info("Demo accounts use the DEMO_PASSWORD value");
        }
        log.info("One-click demo login is available on the /login page while demo mode is enabled.");
    }

    private boolean hasExistingData() {
        return requestRepository.count() > 0
                || userRepository.countByRole(Role.REQUESTER) > 0
                || userRepository.countByRole(Role.TECHNICIAN) > 0;
    }

    private Map<String, Department> seedDepartments() {
        Map<String, Department> departments = new LinkedHashMap<>();
        List<String> names = List.of(
                "Campus Facilities",
                "Computer Science",
                "Electrical & Lighting",
                "Electronics & Communication",
                "Hostel & Residential Life",
                "Information Technology",
                "Mechanical Engineering");
        for (String name : names) {
            Department department = departmentRepository.findByNameIgnoreCase(name)
                    .orElseGet(() -> departmentRepository.save(new Department(name)));
            departments.put(name, department);
        }
        return departments;
    }

    private Map<String, Category> seedCategories(Map<String, Department> departments) {
        Map<String, Category> categories = new LinkedHashMap<>();
        categories.put("Plumbing", createCategory("Plumbing", departments.get("Campus Facilities")));
        categories.put("Furniture & Fixtures",
                createCategory("Furniture & Fixtures", departments.get("Campus Facilities")));
        categories.put("Classroom Equipment",
                createCategory("Classroom Equipment", departments.get("Campus Facilities")));
        categories.put("Wi-Fi & Network",
                createCategory("Wi-Fi & Network", departments.get("Information Technology")));
        categories.put("Computer Lab",
                createCategory("Computer Lab", departments.get("Information Technology")));
        categories.put("Projector & AV",
                createCategory("Projector & AV", departments.get("Information Technology")));
        categories.put("Electrical & Lighting",
                createCategory("Electrical & Lighting", departments.get("Electrical & Lighting")));
        categories.put("Hostel & Water Supply",
                createCategory("Hostel & Water Supply", departments.get("Hostel & Residential Life")));
        return categories;
    }

    private Category createCategory(String name, Department department) {
        return categoryRepository.findByNameIgnoreCase(name)
                .orElseGet(() -> categoryRepository.save(new Category(name, department)));
    }

    private Users seedUsers(Map<String, Department> departments, String passwordHash, LocalDateTime now) {
        User admin = userRepository.findByEmailIgnoreCase(DemoAccounts.ADMIN_EMAIL)
                .orElseGet(() -> createUser(DemoAccounts.ADMIN_NAME, DemoAccounts.ADMIN_EMAIL, Role.ADMIN,
                        departments.get("Campus Facilities"), passwordHash, now.minusDays(180)));

        User priya = createUser(DemoAccounts.STUDENT_NAME, DemoAccounts.STUDENT_EMAIL, Role.REQUESTER,
                departments.get("Computer Science"), passwordHash, now.minusDays(75));
        User arjun = createUser("Arjun Mehta", "arjun.mehta@nexora.local", Role.REQUESTER,
                departments.get("Mechanical Engineering"), passwordHash, now.minusDays(62));
        User sneha = createUser("Sneha Patil", "sneha.patil@nexora.local", Role.REQUESTER,
                departments.get("Electronics & Communication"), passwordHash, now.minusDays(54));

        User rohan = createUser(DemoAccounts.TECHNICIAN_NAME, DemoAccounts.TECHNICIAN_EMAIL, Role.TECHNICIAN,
                departments.get("Campus Facilities"), passwordHash, now.minusDays(140));
        User meera = createUser("Meera Iyer", "meera.iyer@nexora.local", Role.TECHNICIAN,
                departments.get("Information Technology"), passwordHash, now.minusDays(132));
        User imran = createUser("Imran Shaikh", "imran.shaikh@nexora.local", Role.TECHNICIAN,
                departments.get("Electrical & Lighting"), passwordHash, now.minusDays(126));

        return new Users(admin, priya, arjun, sneha, rohan, meera, imran);
    }

    private User createUser(String name, String email, Role role, Department department,
                            String passwordHash, LocalDateTime createdAt) {
        User user = new User(name, email, passwordHash, role);
        user.setDepartment(department);
        user.setActive(true);
        user.setCreatedAt(createdAt);
        return userRepository.save(user);
    }

    private int seedRequests(Users users, Map<String, Category> categories, LocalDateTime now) {
        User admin = users.admin();
        int count = 0;

        // OPEN requests
        Request r1 = createRequest(
                "Water leak under the Chemistry Lab sink",
                "There is a steady drip from the U-bend under the sink in the Chemistry Lab. "
                        + "The floor near the storage cabinet is becoming wet.",
                "Science Block - Chemistry Lab",
                categories.get("Plumbing"), Priority.HIGH, RequestStatus.OPEN,
                users.priya(), null, null,
                now.minusHours(3), now.minusHours(3), null, null);
        history(r1, users.priya(), null, RequestStatus.OPEN, "Request created", now.minusHours(3));
        comment(r1, users.priya(), "The bucket under the sink is filling up quickly.", now.minusHours(2).minusMinutes(35));
        count++;

        Request r2 = createRequest(
                "Projector does not turn on in Lecture Hall 3",
                "The ceiling projector in Lecture Hall 3 only blinks its standby light and never "
                        + "shows a picture. The morning lecture could not use slides.",
                "Academic Block A - Lecture Hall 3",
                categories.get("Projector & AV"), Priority.MEDIUM, RequestStatus.OPEN,
                users.arjun(), null, null,
                now.minusDays(1).minusHours(2), now.minusDays(1).minusHours(2), null, null);
        history(r2, users.arjun(), null, RequestStatus.OPEN, "Request created",
                now.minusDays(1).minusHours(2));
        comment(r2, users.arjun(), "Tried both HDMI cables and the remote; only the standby light blinks.",
                now.minusDays(1).minusMinutes(50));
        count++;

        Request r3 = createRequest(
                "Wi-Fi keeps dropping in the Central Library reading room",
                "The Wi-Fi connection drops every few minutes on the first floor of the Central "
                        + "Library reading room, which makes online journals difficult to use.",
                "Central Library - Reading Room",
                categories.get("Wi-Fi & Network"), Priority.HIGH, RequestStatus.OPEN,
                users.sneha(), null, null,
                now.minusHours(5), now.minusHours(5), null, null);
        history(r3, users.sneha(), null, RequestStatus.OPEN, "Request created", now.minusHours(5));
        comment(r3, users.sneha(), "Signal drops every few minutes on the first floor.", now.minusHours(4).minusMinutes(20));
        count++;

        Request r4 = createRequest(
                "Broken chair in Room 204",
                "One of the student chairs in Room 204 has a loose leg and wobbles badly. "
                        + "It has been moved to the corner so nobody uses it.",
                "Academic Block B - Room 204",
                categories.get("Furniture & Fixtures"), Priority.LOW, RequestStatus.OPEN,
                users.priya(), null, null,
                now.minusDays(3).minusHours(4), now.minusDays(3).minusHours(4), null, null);
        history(r4, users.priya(), null, RequestStatus.OPEN, "Request created", now.minusDays(3).minusHours(4));
        comment(r4, users.priya(), "One leg is loose and the chair wobbles.", now.minusDays(3).minusHours(3));
        count++;

        Request r5 = createRequest(
                "No hot water in Hostel Block A washroom",
                "The washroom on the second floor of Hostel Block A has had no hot water since "
                        + "this morning. The geyser indicator light is off.",
                "Hostel Block A - Second Floor Washroom",
                categories.get("Hostel & Water Supply"), Priority.MEDIUM, RequestStatus.OPEN,
                users.arjun(), null, null,
                now.minusHours(10), now.minusHours(10), null, null);
        history(r5, users.arjun(), null, RequestStatus.OPEN, "Request created", now.minusHours(10));
        comment(r5, users.arjun(), "The geyser indicator is off and the water is cold.", now.minusHours(9).minusMinutes(15));
        count++;

        // ASSIGNED requests
        Request r6 = createRequest(
                "Ceiling fan making a grinding noise",
                "The ceiling fan in Hostel Block B Room 118 makes a loud grinding noise on every "
                        + "speed setting and vibrates noticeably.",
                "Hostel Block B - Room 118",
                categories.get("Electrical & Lighting"), Priority.MEDIUM, RequestStatus.ASSIGNED,
                users.arjun(), users.imran(), null,
                now.minusDays(2), now.minusDays(1).minusHours(6), null, null);
        history(r6, users.arjun(), null, RequestStatus.OPEN, "Request created", now.minusDays(2));
        history(r6, admin, RequestStatus.OPEN, RequestStatus.ASSIGNED,
                "Assigned to " + users.imran().getName(), now.minusDays(1).minusHours(6));
        comment(r6, users.imran(), "I will check the fan bearings first thing tomorrow morning.",
                now.minusDays(1).minusHours(3));
        count++;

        Request r7 = createRequest(
                "Desktop PCs in Lab 1 will not boot",
                "All eight desktop machines in Computer Lab 1 stop at a disk error screen during "
                        + "startup. The lab session this afternoon is affected.",
                "Computer Lab - Lab 1",
                categories.get("Computer Lab"), Priority.CRITICAL, RequestStatus.ASSIGNED,
                users.priya(), users.meera(), null,
                now.minusHours(7), now.minusHours(5), null, null);
        history(r7, users.priya(), null, RequestStatus.OPEN, "Request created", now.minusHours(7));
        history(r7, admin, RequestStatus.OPEN, RequestStatus.ASSIGNED,
                "Assigned to " + users.meera().getName(), now.minusHours(5));
        comment(r7, users.priya(), "All eight machines show a disk error screen.", now.minusHours(6).minusMinutes(30));
        comment(r7, users.meera(), "Checking the lab power supply and network boot server.", now.minusHours(4));
        count++;

        Request r8 = createRequest(
                "Leaking tap in the washroom near the canteen",
                "The second tap in the washroom next to the canteen does not close fully and water "
                        + "is pooling near the entrance.",
                "Canteen Block - Ground Floor Washroom",
                categories.get("Plumbing"), Priority.HIGH, RequestStatus.ASSIGNED,
                users.sneha(), users.rohan(), null,
                now.minusDays(1).minusHours(8), now.minusDays(1), null, null);
        history(r8, users.sneha(), null, RequestStatus.OPEN, "Request created",
                now.minusDays(1).minusHours(8));
        history(r8, admin, RequestStatus.OPEN, RequestStatus.ASSIGNED,
                "Assigned to " + users.rohan().getName(), now.minusDays(1));
        comment(r8, users.sneha(), "Water is pooling near the entrance.", now.minusDays(1).minusHours(5));
        count++;

        Request r9 = createRequest(
                "Whiteboard mount is loose in Tutorial Room 2",
                "The wall-mounted whiteboard in Tutorial Room 2 is tilted and the left bracket is "
                        + "coming away from the wall.",
                "Academic Block B - Tutorial Room 2",
                categories.get("Classroom Equipment"), Priority.LOW, RequestStatus.ASSIGNED,
                users.sneha(), users.rohan(), null,
                now.minusDays(1).minusHours(10), now.minusDays(1), null, null);
        history(r9, users.sneha(), null, RequestStatus.OPEN, "Request created",
                now.minusDays(1).minusHours(10));
        history(r9, admin, RequestStatus.OPEN, RequestStatus.ASSIGNED,
                "Assigned to " + users.rohan().getName(), now.minusDays(1));
        comment(r9, users.sneha(), "The whiteboard is tilted and cannot be written on comfortably.",
                now.minusDays(1).minusHours(8));
        comment(r9, users.rohan(), "I will bring the wall plugs and a spirit level.", now.minusHours(20));
        count++;

        // IN_PROGRESS requests
        Request r10 = createRequest(
                "Blocked drain in the girls' washroom",
                "The floor drain in the girls' washroom in Academic Block A is blocked and water "
                        + "is standing in front of the sinks.",
                "Academic Block A - Washroom",
                categories.get("Plumbing"), Priority.HIGH, RequestStatus.IN_PROGRESS,
                users.sneha(), users.rohan(), null,
                now.minusDays(2).minusHours(6), now.minusDays(1).minusHours(4), null, null);
        history(r10, users.sneha(), null, RequestStatus.OPEN, "Request created",
                now.minusDays(2).minusHours(6));
        history(r10, admin, RequestStatus.OPEN, RequestStatus.ASSIGNED,
                "Assigned to " + users.rohan().getName(), now.minusDays(2));
        history(r10, users.rohan(), RequestStatus.ASSIGNED, RequestStatus.IN_PROGRESS,
                "Started work on site", now.minusDays(1).minusHours(4));
        comment(r10, users.rohan(), "Drain rodding is in progress; will test the flow after lunch.",
                now.minusDays(1).minusHours(1));
        count++;

        Request r11 = createRequest(
                "Network switch offline in the Admin Block",
                "The network switch serving the Admin Block is offline, so wired and wireless "
                        + "access is unavailable across the building.",
                "Admin Block - Server Room",
                categories.get("Wi-Fi & Network"), Priority.CRITICAL, RequestStatus.IN_PROGRESS,
                users.arjun(), users.meera(), null,
                now.minusHours(9), now.minusHours(6), null, null);
        history(r11, users.arjun(), null, RequestStatus.OPEN, "Request created", now.minusHours(9));
        history(r11, admin, RequestStatus.OPEN, RequestStatus.ASSIGNED,
                "Assigned to " + users.meera().getName(), now.minusHours(8));
        history(r11, users.meera(), RequestStatus.ASSIGNED, RequestStatus.IN_PROGRESS,
                "Started work on site", now.minusHours(6));
        comment(r11, users.arjun(), "This is blocking admin Wi-Fi across the whole block.",
                now.minusHours(8).minusMinutes(45));
        comment(r11, admin, "Please prioritize this before the afternoon meeting.", now.minusHours(7).minusMinutes(30));
        comment(r11, users.meera(), "Replaced the uplink patch cable and restarting the switch.",
                now.minusHours(2));
        count++;

        Request r12 = createRequest(
                "Flickering tube light in the main corridor",
                "The tube light in the Hostel Block A ground floor corridor flickers constantly "
                        + "and sometimes switches off completely.",
                "Hostel Block A - Ground Floor Corridor",
                categories.get("Electrical & Lighting"), Priority.MEDIUM, RequestStatus.IN_PROGRESS,
                users.priya(), users.imran(), null,
                now.minusDays(2).minusHours(2), now.minusHours(6), null, null);
        history(r12, users.priya(), null, RequestStatus.OPEN, "Request created",
                now.minusDays(2).minusHours(2));
        history(r12, admin, RequestStatus.OPEN, RequestStatus.ASSIGNED,
                "Assigned to " + users.imran().getName(), now.minusDays(1).minusHours(20));
        history(r12, users.imran(), RequestStatus.ASSIGNED, RequestStatus.IN_PROGRESS,
                "Started work on site", now.minusHours(6));
        comment(r12, users.imran(), "Starter looks faulty; replacing the fitting now.", now.minusHours(4));
        count++;

        // RESOLVED requests
        String resolvedLightNotes = "Replaced the tube light and starter; tested the fixture twice.";
        Request r13 = createRequest(
                "Blown tube light in the library entrance",
                "The tube light above the Central Library entrance is not working, leaving the "
                        + "steps dark in the evening.",
                "Central Library - Entrance",
                categories.get("Electrical & Lighting"), Priority.MEDIUM, RequestStatus.RESOLVED,
                users.priya(), users.imran(), resolvedLightNotes,
                now.minusDays(4), now.minusHours(5), now.minusHours(5), null);
        history(r13, users.priya(), null, RequestStatus.OPEN, "Request created", now.minusDays(4));
        history(r13, admin, RequestStatus.OPEN, RequestStatus.ASSIGNED,
                "Assigned to " + users.imran().getName(), now.minusDays(3).minusHours(20));
        history(r13, users.imran(), RequestStatus.ASSIGNED, RequestStatus.IN_PROGRESS,
                "Started work on site", now.minusDays(3).minusHours(2));
        history(r13, users.imran(), RequestStatus.IN_PROGRESS, RequestStatus.RESOLVED,
                resolvedLightNotes, now.minusHours(5));
        comment(r13, users.priya(), "Thank you, it is much brighter now.", now.minusHours(4));
        count++;

        String resolvedCableNotes = "Installed a new 3 m HDMI cable and labelled it for the seminar room.";
        Request r14 = createRequest(
                "HDMI cable missing from the seminar room podium",
                "The HDMI cable normally kept in the Seminar Hall podium drawer is missing, so "
                        + "laptops cannot be connected to the projector.",
                "Seminar Hall - Podium",
                categories.get("Projector & AV"), Priority.LOW, RequestStatus.RESOLVED,
                users.sneha(), users.meera(), resolvedCableNotes,
                now.minusDays(5), now.minusDays(1).minusHours(2),
                now.minusDays(1).minusHours(2), null);
        history(r14, users.sneha(), null, RequestStatus.OPEN, "Request created", now.minusDays(5));
        history(r14, admin, RequestStatus.OPEN, RequestStatus.ASSIGNED,
                "Assigned to " + users.meera().getName(), now.minusDays(4).minusHours(18));
        history(r14, users.meera(), RequestStatus.ASSIGNED, RequestStatus.IN_PROGRESS,
                "Started work on site", now.minusDays(4).minusHours(2));
        history(r14, users.meera(), RequestStatus.IN_PROGRESS, RequestStatus.RESOLVED,
                resolvedCableNotes, now.minusDays(1).minusHours(2));
        comment(r14, users.sneha(), "Thanks, I can see the new cable in the podium drawer.",
                now.minusDays(1));
        count++;

        // CLOSED requests
        String wifiNotes = "Added a second access point near the reading room and balanced the channels.";
        Request r15 = createRequest(
                "Slow Wi-Fi near the library study desks",
                "The Wi-Fi signal near the study desks at the back of the Central Library reading "
                        + "room is weak and pages take a long time to load.",
                "Central Library - Reading Room",
                categories.get("Wi-Fi & Network"), Priority.MEDIUM, RequestStatus.CLOSED,
                users.arjun(), users.meera(), wifiNotes,
                now.minusDays(12), now.minusDays(7),
                now.minusDays(8), now.minusDays(7));
        history(r15, users.arjun(), null, RequestStatus.OPEN, "Request created", now.minusDays(12));
        history(r15, admin, RequestStatus.OPEN, RequestStatus.ASSIGNED,
                "Assigned to " + users.meera().getName(), now.minusDays(11).minusHours(18));
        history(r15, users.meera(), RequestStatus.ASSIGNED, RequestStatus.IN_PROGRESS,
                "Started work on site", now.minusDays(11).minusHours(4));
        history(r15, users.meera(), RequestStatus.IN_PROGRESS, RequestStatus.RESOLVED,
                wifiNotes, now.minusDays(8));
        history(r15, users.arjun(), RequestStatus.RESOLVED, RequestStatus.CLOSED,
                "Confirmed fix and closed request", now.minusDays(7));
        comment(r15, users.meera(), "Confirmed speed above 80 Mbps.", now.minusDays(8).minusHours(1));
        comment(r15, users.arjun(), "Pages load much faster now.", now.minusDays(7).minusHours(2));
        count++;

        String timerNotes = "Replaced the faulty timer switch in the distribution board.";
        Request r16 = createRequest(
                "Corridor lights not switching off at night",
                "The ground floor corridor lights in Hostel Block B stay on all night because "
                        + "the timer switch no longer clicks off.",
                "Hostel Block B - Ground Floor",
                categories.get("Electrical & Lighting"), Priority.HIGH, RequestStatus.CLOSED,
                users.priya(), users.imran(), timerNotes,
                now.minusDays(15), now.minusDays(10),
                now.minusDays(11), now.minusDays(10));
        history(r16, users.priya(), null, RequestStatus.OPEN, "Request created", now.minusDays(15));
        history(r16, admin, RequestStatus.OPEN, RequestStatus.ASSIGNED,
                "Assigned to " + users.imran().getName(), now.minusDays(14).minusHours(18));
        history(r16, users.imran(), RequestStatus.ASSIGNED, RequestStatus.IN_PROGRESS,
                "Started work on site", now.minusDays(14).minusHours(4));
        history(r16, users.imran(), RequestStatus.IN_PROGRESS, RequestStatus.RESOLVED,
                timerNotes, now.minusDays(11));
        history(r16, users.priya(), RequestStatus.RESOLVED, RequestStatus.CLOSED,
                "Confirmed fix and closed request", now.minusDays(10));
        comment(r16, users.priya(), "The lights are now turning off at 11 pm as expected.",
                now.minusDays(10).minusHours(1));
        count++;

        // REOPENED request
        String printerNotes = "Cleared the paper jam and replaced the pickup roller.";
        String reopenReason = "Still jams every time we print more than five pages.";
        Request r17 = createRequest(
                "Printer jam in Computer Lab",
                "The shared printer in Computer Lab 2 jams after every few pages and the display "
                        + "shows a paper feed error.",
                "Computer Lab - Lab 2",
                categories.get("Computer Lab"), Priority.HIGH, RequestStatus.REOPENED,
                users.priya(), users.meera(), printerNotes,
                now.minusDays(6), now.minusDays(1).minusHours(4), null, null);
        history(r17, users.priya(), null, RequestStatus.OPEN, "Request created", now.minusDays(6));
        history(r17, admin, RequestStatus.OPEN, RequestStatus.ASSIGNED,
                "Assigned to " + users.meera().getName(), now.minusDays(5).minusHours(18));
        history(r17, users.meera(), RequestStatus.ASSIGNED, RequestStatus.IN_PROGRESS,
                "Started work on site", now.minusDays(5).minusHours(2));
        history(r17, users.meera(), RequestStatus.IN_PROGRESS, RequestStatus.RESOLVED,
                printerNotes, now.minusDays(3));
        history(r17, users.priya(), RequestStatus.RESOLVED, RequestStatus.REOPENED,
                reopenReason, now.minusDays(1).minusHours(4));
        comment(r17, users.meera(), "Cleared the paper jam and replaced the pickup roller.", now.minusDays(3));
        comment(r17, users.priya(), "It jammed again during the lab session.",
                now.minusDays(1).minusHours(5));
        count++;

        // REJECTED request
        String rejectReason = "Personal devices are not covered by campus maintenance; "
                + "please use the loaner chargers at the front desk.";
        Request r18 = createRequest(
                "Replacement charger for personal laptop",
                "My personal laptop charger stopped working and I would like the college to "
                        + "replace it.",
                "Computer Lab - Lab 1",
                categories.get("Computer Lab"), Priority.LOW, RequestStatus.REJECTED,
                users.arjun(), null, null,
                now.minusDays(4), now.minusDays(3).minusHours(20), null, null);
        history(r18, users.arjun(), null, RequestStatus.OPEN, "Request created", now.minusDays(4));
        history(r18, admin, RequestStatus.OPEN, RequestStatus.REJECTED, rejectReason,
                now.minusDays(3).minusHours(20));
        comment(r18, users.arjun(), "This is my personal laptop charger, please replace it.",
                now.minusDays(4).plusHours(1));
        count++;

        // CANCELLED request
        Request r19 = createRequest(
                "Duplicate report: wobbling chair in Room 204",
                "Reporting the same loose chair in Room 204 again because I did not see the "
                        + "earlier request.",
                "Academic Block B - Room 204",
                categories.get("Furniture & Fixtures"), Priority.LOW, RequestStatus.CANCELLED,
                users.sneha(), null, null,
                now.minusDays(2).minusHours(22), now.minusDays(2).minusHours(20), null, null);
        history(r19, users.sneha(), null, RequestStatus.OPEN, "Request created",
                now.minusDays(2).minusHours(22));
        history(r19, users.sneha(), RequestStatus.OPEN, RequestStatus.CANCELLED,
                "Cancelled by requester after finding an existing report",
                now.minusDays(2).minusHours(20));
        comment(r19, users.sneha(), "I found an existing report for the same chair; cancelling this duplicate.",
                now.minusDays(2).minusHours(21));
        count++;

        return count;
    }

    private Request createRequest(String title, String description, String location, Category category,
                                  Priority priority, RequestStatus status, User createdBy, User assignedTo,
                                  String resolutionNotes, LocalDateTime createdAt, LocalDateTime updatedAt,
                                  LocalDateTime resolvedAt, LocalDateTime closedAt) {
        Request request = new Request();
        request.setRequestNo(requestNumberGenerator.temporary());
        request.setTitle(title);
        request.setDescription(description);
        request.setLocation(location);
        request.setCategory(category);
        request.setPriority(priority);
        request.setStatus(status);
        request.setCreatedBy(createdBy);
        request.setAssignedTo(assignedTo);
        request.setResolutionNotes(resolutionNotes);
        request.setCreatedAt(createdAt);
        request.setUpdatedAt(updatedAt);
        request.setResolvedAt(resolvedAt);
        request.setClosedAt(closedAt);
        Request saved = requestRepository.saveAndFlush(request);
        // Native update keeps the seeded updatedAt intact (a managed entity
        // change would trigger @PreUpdate and set updatedAt to now).
        requestRepository.updateRequestNo(saved.getId(),
                requestNumberGenerator.format(saved.getId()));
        return saved;
    }

    private void history(Request request, User actor, RequestStatus oldStatus, RequestStatus newStatus,
                         String note, LocalDateTime changedAt) {
        RequestHistory entry = new RequestHistory(request, actor, oldStatus, newStatus, note);
        entry.setChangedAt(changedAt);
        requestHistoryRepository.save(entry);
    }

    private void comment(Request request, User author, String message, LocalDateTime createdAt) {
        Comment entry = new Comment(request, author, message);
        entry.setCreatedAt(createdAt);
        commentRepository.save(entry);
    }

    private static String generatePassword() {
        byte[] bytes = new byte[18];
        PASSWORD_RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private record Users(
            User admin,
            User priya,
            User arjun,
            User sneha,
            User rohan,
            User meera,
            User imran) {
    }
}
