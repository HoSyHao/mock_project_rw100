package com.minisocial.dto.response;

import com.minisocial.entity.Conversation;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
public class ConversationResponse {
    private Long id;
    private Conversation.Type conversationType;
    private String title;
    private List<UserSummaryResponse> participants;
    private UserSummaryResponse otherParticipant;
    private String otherParticipantNickname;
    private DirectMessageSummaryResponse lastMessage;
    private long unreadCount;
    private LocalDateTime lastMessageAt;
    private LocalDateTime createdAt;
}
