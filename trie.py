class TrieNode:
    def __init__(self):
        self.children=[None]*26     #Creating Trie Node in 26 letter
        self.IsEndOfWord=False        # showing end of word

class Trie:
    def __init__(self):
        self.root=TrieNode()
    # Inserting word  in Trie
    def insert(self,key):
        curr=self.root   #initialize the curr pointer with root node
        for c in key:
            index=ord(c)-ord('a')       # checking the word exists in the Trie or not
            if curr.children[index]==None:    # making a new node
                curr.children[index]=TrieNode()       #keeping the reference for the newly created node
            curr=curr.children[index]       #moving curr pointer to newly created node
        curr.IsEndOfWord=True       #marking the end of word

    #Searching word in Trie
    def search(self,key):
        curr=self.root
        for c in key:
            index=ord(c)-ord('a')
            if curr.children[index]==None:
                return False    #if node doesnt exists in Trie  returns false
            curr=curr.children[index]
        return curr.IsEndOfWord     #returns true if the word exists and ending marked

    # Prefix Searching in trie
    def is_prefix(self,prefix):
        curr=self.root
        for c in prefix:
            index=ord(c)-ord('a')

            if curr.children[index]==None:
                return False
            curr=curr.children[index]
        return True


trie=Trie()
arr=["and","ant","do","dad"]
for s in arr:
    trie.insert(s)
searchKeys=["do","gee","bat"]
for s in searchKeys:
    if trie.search(s):
        print("true",end=" ")
    else:
        print("false",end=" ")

print('\n')

prefixKeys=["ge","ba","d","de"]
for s in prefixKeys:
    if trie.is_prefix(s):
        print("true",end=" ")
    else:
        print("false",end=" ")
