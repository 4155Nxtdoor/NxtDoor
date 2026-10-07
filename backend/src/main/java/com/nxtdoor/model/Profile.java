package com.nxtdoor.model;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.Table;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "profiles")
public class Profile {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "user_id", nullable = false, unique = true)
    private UUID userId;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(length = 500)
    private String bio;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "profile_interests", joinColumns = @JoinColumn(name = "profile_id"))
    @Column(name = "interest", nullable = false, length = 50)
    private List<String> interests = new ArrayList<>();

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "profile_photos", joinColumns = @JoinColumn(name = "profile_id"))
    @OrderColumn(name = "photo_order")
    @Column(name = "photo_url", nullable = false, length = 2048)
    private List<String> photoUrls = new ArrayList<>();

    protected Profile() {
    }

    public Profile(UUID userId, String name, String bio, List<String> interests) {
        this.userId = userId;
        this.name = name;
        this.bio = bio;
        this.interests = cleanInterests(interests);
    }

    public UUID getId() { return id; }
    public UUID getUserId() { return userId; }
    public String getName() { return name; }
    public String getBio() { return bio; }
    public List<String> getInterests() { return interests; }
    public List<String> getPhotoUrls() { return photoUrls; }
    public void update(String name, String bio, List<String> interests) {
        this.name = name;
        this.bio = bio;
        this.interests = cleanInterests(interests);
    }
    public void addPhoto(String photoUrl) { this.photoUrls.add(photoUrl); }
    public boolean removePhoto(String photoUrl) { return this.photoUrls.remove(photoUrl); }

    /** Trims tags and drops blanks and case-insensitive duplicates, which the table's key rejects. */
    private static List<String> cleanInterests(List<String> interests) {
        var unique = new LinkedHashMap<String, String>();
        if (interests != null) {
            for (String interest : interests) {
                if (interest != null && !interest.isBlank()) {
                    unique.putIfAbsent(interest.trim().toLowerCase(), interest.trim());
                }
            }
        }
        return new ArrayList<>(unique.values());
    }
}