import java.util.*;
public class Solution {
    @SuppressWarnings("unchecked") static Map<String,Object> obj(Object x) { return (Map<String,Object>)x; }
    @SuppressWarnings("unchecked") static List<Object> list(Object x) { return (List<Object>)x; }
    static long num(Object x) { return ((Number)x).longValue(); }
    static String str(Object x) { return (String)x; }
    static long[] arr(Object x) { List<Object> a=list(x); long[] r=new long[a.size()]; for(int i=0;i<r.length;i++)r[i]=num(a.get(i)); return r; }
    static List<Object> boxed(long[] a) { List<Object> r=new ArrayList<>(); for(long x:a)r.add(x);return r; }
    public static Object solve(Object data) {
        Map<String,Object> d=obj(data);
Map<Long,Set<Long>> follows=new HashMap<>();List<long[]> posts=new ArrayList<>();List<Object> out=new ArrayList<>();for(Object raw:list(d.get("operations"))){Map<String,Object> o=obj(raw);String op=str(o.get("op"));if(op.equals("post")){posts.add(new long[]{num(o.get("user")),num(o.get("tweet"))});out.add(null);}else if(op.equals("follow")||op.equals("unfollow")){long a=num(o.get("follower")),b=num(o.get("followee"));Set<Long> s=follows.computeIfAbsent(a,k->new HashSet<>());if(a!=b){if(op.equals("follow"))s.add(b);else s.remove(b);}out.add(null);}else{long u=num(o.get("user"));Set<Long> s=follows.getOrDefault(u,Collections.emptySet());List<Object> feed=new ArrayList<>();for(int i=posts.size()-1;i>=0&&feed.size()<10;i--){long[] t=posts.get(i);if(t[0]==u||s.contains(t[0]))feed.add(t[1]);}out.add(feed);}}return out;
    }
}
