package com.nexora.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.nexora.dto.CommentRequest;
import com.nexora.dto.CommentResponse;
import com.nexora.entity.Category;
import com.nexora.entity.Comment;
import com.nexora.entity.Department;
import com.nexora.entity.Priority;
import com.nexora.entity.Request;
import com.nexora.entity.RequestStatus;
import com.nexora.entity.Role;
import com.nexora.entity.User;
import com.nexora.exception.ResourceNotFoundException;
import com.nexora.repository.CommentRepository;
import com.nexora.repository.RequestRepository;
import com.nexora.repository.UserRepository;
import com.nexora.security.AppUserPrincipal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;

@ExtendWith(MockitoExtension.class)
class CommentServiceTest {

    @Mock
    private CommentRepository commentRepository;

    @Mock
    private RequestRepository requestRepository;

    @Mock
    private UserRepository userRepository;

    private CommentService commentService;

    private final User requester = user(10L, "Asha", Role.REQUESTER);
    private final User otherRequester = user(11L, "Bina", Role.REQUESTER);
    private final User technician = user(20L, "Ravi", Role.TECHNICIAN);
    private final User admin = user(1L, "Admin", Role.ADMIN);

    @BeforeEach
    void setUp() {
        commentService = new CommentService(commentRepository, requestRepository, userRepository,
                new RequestAccess());
    }

    @Test
    void addComment_ownerCanCommentAndMessageIsTrimmed() {
        Request request = request(requester, null);
        when(requestRepository.findDetailedById(24L)).thenReturn(Optional.of(request));
        when(userRepository.findById(10L)).thenReturn(Optional.of(requester));
        when(commentRepository.save(any(Comment.class))).thenAnswer(invocation -> {
            Comment comment = invocation.getArgument(0);
            comment.setId(5L);
            comment.setCreatedAt(LocalDateTime.now());
            return comment;
        });

        CommentResponse response = commentService.addComment(24L, new CommentRequest("  Any update?  "),
                principal(requester));

        assertThat(response.id()).isEqualTo(5L);
        assertThat(response.requestId()).isEqualTo(24L);
        assertThat(response.userId()).isEqualTo(10L);
        assertThat(response.userName()).isEqualTo("Asha");
        assertThat(response.userRole()).isEqualTo(Role.REQUESTER);
        assertThat(response.message()).isEqualTo("Any update?");
        assertThat(response.createdAt()).isNotNull();

        ArgumentCaptor<Comment> captor = ArgumentCaptor.forClass(Comment.class);
        verify(commentRepository).save(captor.capture());
        assertThat(captor.getValue().getRequest()).isSameAs(request);
        assertThat(captor.getValue().getUser()).isSameAs(requester);
    }

    @Test
    void addComment_assignedTechnicianAndAdminCanComment() {
        Request request = request(requester, technician);
        when(requestRepository.findDetailedById(24L)).thenReturn(Optional.of(request));
        when(userRepository.findById(20L)).thenReturn(Optional.of(technician));
        when(userRepository.findById(1L)).thenReturn(Optional.of(admin));
        when(commentRepository.save(any(Comment.class))).thenAnswer(invocation -> {
            Comment comment = invocation.getArgument(0);
            comment.setId(6L);
            comment.setCreatedAt(LocalDateTime.now());
            return comment;
        });

        assertThat(commentService.addComment(24L, new CommentRequest("On my way"), principal(technician))
                .userRole()).isEqualTo(Role.TECHNICIAN);
        assertThat(commentService.addComment(24L, new CommentRequest("Please prioritize"), principal(admin))
                .userRole()).isEqualTo(Role.ADMIN);
    }

    @Test
    void addComment_rejectsUsersWhoCannotViewTheRequest() {
        Request request = request(requester, null);
        when(requestRepository.findDetailedById(24L)).thenReturn(Optional.of(request));

        assertThatThrownBy(() -> commentService.addComment(24L, new CommentRequest("Hi"),
                principal(otherRequester)))
                .isInstanceOf(AccessDeniedException.class);
        assertThatThrownBy(() -> commentService.addComment(24L, new CommentRequest("Hi"),
                principal(technician)))
                .isInstanceOf(AccessDeniedException.class);

        verifyNoInteractions(commentRepository, userRepository);
    }

    @Test
    void addComment_throwsWhenRequestIsMissing() {
        when(requestRepository.findDetailedById(404L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> commentService.addComment(404L, new CommentRequest("Hi"),
                principal(requester)))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessageContaining("Request not found");

        verifyNoInteractions(commentRepository);
    }

    @Test
    void listComments_returnsChronologicalCommentsForPermittedUsers() {
        Request request = request(requester, technician);
        when(requestRepository.findDetailedById(24L)).thenReturn(Optional.of(request));
        Comment first = new Comment(request, requester, "First");
        first.setId(1L);
        first.setCreatedAt(LocalDateTime.now().minusMinutes(10));
        Comment second = new Comment(request, technician, "Second");
        second.setId(2L);
        second.setCreatedAt(LocalDateTime.now());
        when(commentRepository.findByRequestIdOrderByCreatedAtAscIdAsc(24L))
                .thenReturn(List.of(first, second));

        List<CommentResponse> ownerView = commentService.listComments(24L, principal(requester));
        List<CommentResponse> techView = commentService.listComments(24L, principal(technician));
        List<CommentResponse> adminView = commentService.listComments(24L, principal(admin));

        assertThat(ownerView).hasSize(2);
        assertThat(ownerView.get(0).message()).isEqualTo("First");
        assertThat(ownerView.get(0).userId()).isEqualTo(10L);
        assertThat(ownerView.get(1).message()).isEqualTo("Second");
        assertThat(ownerView.get(1).userName()).isEqualTo("Ravi");
        assertThat(ownerView.get(1).userRole()).isEqualTo(Role.TECHNICIAN);
        assertThat(techView).hasSize(2);
        assertThat(adminView).hasSize(2);
    }

    @Test
    void listComments_rejectsOtherRequesterAndMissingRequest() {
        Request request = request(requester, null);
        when(requestRepository.findDetailedById(24L)).thenReturn(Optional.of(request));

        assertThatThrownBy(() -> commentService.listComments(24L, principal(otherRequester)))
                .isInstanceOf(AccessDeniedException.class);
        verifyNoInteractions(commentRepository);

        when(requestRepository.findDetailedById(404L)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> commentService.listComments(404L, principal(requester)))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    private static Request request(User creator, User assignee) {
        Department department = new Department("IT");
        department.setId(1L);
        Category category = new Category("Network", department);
        category.setId(3L);
        Request request = new Request();
        request.setId(24L);
        request.setRequestNo("NXR-1024");
        request.setTitle("Projector not working");
        request.setDescription("No display");
        request.setLocation("Lab 2");
        request.setCategory(category);
        request.setPriority(Priority.MEDIUM);
        request.setStatus(RequestStatus.OPEN);
        request.setCreatedBy(creator);
        request.setAssignedTo(assignee);
        request.setCreatedAt(LocalDateTime.now());
        request.setUpdatedAt(LocalDateTime.now());
        return request;
    }

    private static User user(Long id, String name, Role role) {
        User user = new User(name, "user" + id + "@example.com", "hash", role);
        user.setId(id);
        user.setActive(true);
        return user;
    }

    private static AppUserPrincipal principal(User user) {
        return new AppUserPrincipal(user);
    }
}
