package com.nexora.config;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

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
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicLong;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

@ExtendWith(MockitoExtension.class)
class DemoDataSeederTest {

    @Mock
    private DepartmentRepository departmentRepository;
    @Mock
    private CategoryRepository categoryRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private RequestRepository requestRepository;
    @Mock
    private RequestHistoryRepository requestHistoryRepository;
    @Mock
    private CommentRepository commentRepository;
    @Mock
    private PasswordEncoder passwordEncoder;

    @Test
    void skipsWhenDatabaseAlreadyContainsData() {
        when(requestRepository.count()).thenReturn(1L);
        DemoDataSeeder seeder = seeder("");

        seeder.run(null);

        verifyNoInteractions(departmentRepository, categoryRepository, userRepository,
                requestHistoryRepository, commentRepository, passwordEncoder);
        verify(requestRepository, never()).saveAndFlush(any());
    }

    @Test
    void rejectsShortConfiguredPassword() {
        DemoDataSeeder seeder = seeder("short");

        assertThatThrownBy(() -> seeder.run(null))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("DEMO_PASSWORD");

        verifyNoInteractions(passwordEncoder, commentRepository);
        verify(requestRepository, never()).saveAndFlush(any());
    }

    @Test
    void skipsWhenNoActiveAdminExists() {
        when(userRepository.findAllByRoleOrderByNameAsc(Role.ADMIN)).thenReturn(List.of());
        DemoDataSeeder seeder = seeder("demo-password-123");

        seeder.run(null);

        verifyNoInteractions(passwordEncoder, commentRepository);
        verify(requestRepository, never()).saveAndFlush(any());
    }

    @Test
    @SuppressWarnings("unchecked")
    void seedsRealisticDatasetOnEmptyDatabase() {
        AtomicLong ids = new AtomicLong();
        AtomicLong requestIds = new AtomicLong();
        when(userRepository.findAllByRoleOrderByNameAsc(Role.ADMIN))
                .thenReturn(List.of(admin()));
        when(passwordEncoder.encode("demo-password-123")).thenReturn("encoded-demo-password");
        when(departmentRepository.save(any(Department.class))).thenAnswer(invocation -> {
            Department department = invocation.getArgument(0);
            department.setId(ids.incrementAndGet());
            return department;
        });
        when(categoryRepository.save(any(Category.class))).thenAnswer(invocation -> {
            Category category = invocation.getArgument(0);
            category.setId(ids.incrementAndGet());
            return category;
        });
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> {
            User user = invocation.getArgument(0);
            user.setId(ids.incrementAndGet());
            return user;
        });
        when(requestRepository.saveAndFlush(any(Request.class))).thenAnswer(invocation -> {
            Request request = invocation.getArgument(0);
            request.setId(requestIds.incrementAndGet());
            return request;
        });
        when(requestHistoryRepository.save(any(RequestHistory.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(commentRepository.save(any(Comment.class))).thenAnswer(invocation -> invocation.getArgument(0));

        seeder("demo-password-123").run(null);

        ArgumentCaptor<Department> departmentCaptor = ArgumentCaptor.forClass(Department.class);
        verify(departmentRepository, times(7)).save(departmentCaptor.capture());
        assertThat(departmentCaptor.getAllValues())
                .extracting(Department::getName)
                .contains("Campus Facilities", "Information Technology", "Electrical & Lighting",
                        "Hostel & Residential Life", "Computer Science", "Mechanical Engineering",
                        "Electronics & Communication");

        ArgumentCaptor<Category> categoryCaptor = ArgumentCaptor.forClass(Category.class);
        verify(categoryRepository, times(8)).save(categoryCaptor.capture());
        assertThat(categoryCaptor.getAllValues())
                .extracting(Category::getName)
                .contains("Plumbing", "Wi-Fi & Network", "Computer Lab", "Projector & AV",
                        "Electrical & Lighting", "Hostel & Water Supply");

        ArgumentCaptor<User> userCaptor = ArgumentCaptor.forClass(User.class);
        verify(userRepository, times(6)).save(userCaptor.capture());
        List<User> users = userCaptor.getAllValues();
        assertThat(users).extracting(User::getRole)
                .containsExactly(Role.REQUESTER, Role.REQUESTER, Role.REQUESTER,
                        Role.TECHNICIAN, Role.TECHNICIAN, Role.TECHNICIAN);
        assertThat(users).allSatisfy(user -> {
            assertThat(user.getActive()).isTrue();
            assertThat(user.getDepartment()).isNotNull();
            assertThat(user.getPasswordHash()).isEqualTo("encoded-demo-password");
        });
        assertThat(users).extracting(User::getEmail)
                .contains("priya.sharma@nexora.local", "arjun.mehta@nexora.local",
                        "sneha.patil@nexora.local", "rohan.kulkarni@nexora.local",
                        "meera.iyer@nexora.local", "imran.shaikh@nexora.local");

        ArgumentCaptor<Request> requestCaptor = ArgumentCaptor.forClass(Request.class);
        verify(requestRepository, times(19)).saveAndFlush(requestCaptor.capture());
        List<Request> requests = requestCaptor.getAllValues();
        ArgumentCaptor<String> requestNoCaptor = ArgumentCaptor.forClass(String.class);
        verify(requestRepository, times(19)).updateRequestNo(any(), requestNoCaptor.capture());
        assertThat(requestNoCaptor.getAllValues())
                .containsExactlyElementsOf(
                        java.util.stream.IntStream.rangeClosed(1001, 1019)
                                .mapToObj(number -> "NXR-" + number)
                                .toList());
        assertThat(requests).allSatisfy(request -> assertThat(request.getRequestNo()).startsWith("TMP-"));

        Map<RequestStatus, Long> statusCounts = requests.stream()
                .collect(Collectors.groupingBy(Request::getStatus, Collectors.counting()));
        assertThat(statusCounts).containsEntry(RequestStatus.OPEN, 5L)
                .containsEntry(RequestStatus.ASSIGNED, 4L)
                .containsEntry(RequestStatus.IN_PROGRESS, 3L)
                .containsEntry(RequestStatus.RESOLVED, 2L)
                .containsEntry(RequestStatus.CLOSED, 2L)
                .containsEntry(RequestStatus.REOPENED, 1L)
                .containsEntry(RequestStatus.REJECTED, 1L)
                .containsEntry(RequestStatus.CANCELLED, 1L);

        Map<String, Long> categoryCounts = requests.stream()
                .collect(Collectors.groupingBy(request -> request.getCategory().getName(), Collectors.counting()));
        assertThat(categoryCounts).containsEntry("Plumbing", 3L)
                .containsEntry("Wi-Fi & Network", 3L)
                .containsEntry("Electrical & Lighting", 4L)
                .containsEntry("Computer Lab", 3L)
                .containsEntry("Projector & AV", 2L)
                .containsEntry("Furniture & Fixtures", 2L)
                .containsEntry("Classroom Equipment", 1L)
                .containsEntry("Hostel & Water Supply", 1L);

        Map<RequestStatus, Request> byStatus = requests.stream()
                .collect(Collectors.toMap(Request::getStatus, Function.identity(), (first, second) -> first));
        Request resolved = requests.stream()
                .filter(request -> request.getStatus() == RequestStatus.RESOLVED && request.getResolvedAt() != null)
                .findFirst()
                .orElseThrow();
        assertThat(resolved.getResolutionNotes()).isNotBlank();
        assertThat(byStatus.get(RequestStatus.CLOSED).getResolvedAt()).isNotNull();
        assertThat(byStatus.get(RequestStatus.CLOSED).getClosedAt()).isNotNull();
        assertThat(byStatus.get(RequestStatus.REOPENED).getResolvedAt()).isNull();
        assertThat(byStatus.get(RequestStatus.REOPENED).getAssignedTo()).isNotNull();
        assertThat(byStatus.get(RequestStatus.REJECTED).getAssignedTo()).isNull();
        assertThat(requests).allSatisfy(request -> {
            assertThat(request.getTitle()).isNotBlank();
            assertThat(request.getDescription()).isNotBlank();
            assertThat(request.getLocation()).isNotBlank();
            assertThat(request.getCreatedBy()).isNotNull();
            assertThat(request.getCreatedAt()).isNotNull();
            assertThat(request.getUpdatedAt()).isNotNull();
        });
        assertThat(requests).filteredOn(request -> request.getPriority() == Priority.CRITICAL).hasSize(2);

        verify(requestHistoryRepository, times(49)).save(any(RequestHistory.class));
        verify(commentRepository, times(25)).save(any(Comment.class));
        verify(passwordEncoder).encode("demo-password-123");
    }

    private DemoDataSeeder seeder(String password) {
        return new DemoDataSeeder(
                departmentRepository,
                categoryRepository,
                userRepository,
                requestRepository,
                requestHistoryRepository,
                commentRepository,
                passwordEncoder,
                new RequestNumberGenerator(),
                password);
    }

    private User admin() {
        User admin = new User("College Admin", "admin@nexora.local", "hash", Role.ADMIN);
        admin.setId(1L);
        admin.setActive(true);
        return admin;
    }
}
