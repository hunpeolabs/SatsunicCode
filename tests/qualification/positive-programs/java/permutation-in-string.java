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
String s=str(d.get("text")),p=str(d.get("pattern"));if(p.isEmpty())return true;int[]c=new int[26];for(char x:p.toCharArray())c[x-'a']++;for(int i=0;i<s.length();i++){c[s.charAt(i)-'a']--;if(i>=p.length())c[s.charAt(i-p.length())-'a']++;if(i>=p.length()-1){boolean zero=true;for(int x:c)if(x!=0)zero=false;if(zero)return true;}}return false;
    }
}
