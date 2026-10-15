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
String s=str(d.get("text")),p=str(d.get("pattern"));long[]rem=arr(d.get("removable"));int[]order=new int[s.length()];Arrays.fill(order,Integer.MAX_VALUE);for(int i=0;i<rem.length;i++)order[(int)rem[i]]=i;int lo=0,hi=rem.length;while(lo<hi){int m=(lo+hi+1)/2,matched=0;for(int i=0;i<s.length()&&matched<p.length();i++)if(order[i]>=m&&s.charAt(i)==p.charAt(matched))matched++;if(matched==p.length())lo=m;else hi=m-1;}return lo;
    }
}
